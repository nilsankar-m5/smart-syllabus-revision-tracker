import assert from 'node:assert/strict';
import test from 'node:test';
import { buildLearning, definitionPair, makePractice, readNumbered } from '../src/learning.mjs';

test('definition rules handle explicit cues and decline narrative or incomplete text', () => {
  assert.deepEqual(definitionPair('Aperture may be defined as the opening through which light passes.'),
    { term: 'Aperture', definition: 'the opening through which light passes.' });
  assert.equal(definitionPair('It is a device that measures distance.'), null);
  assert.equal(definitionPair('Focal length refers to the distance from'), null);
  assert.equal(definitionPair('The following is an account of the experiment.'), null);
});

test('numbering preserves continuations and decimal text', () => {
  const rows = ['1 What changes?', '2.75 units are recorded.', 'Answer 2: Explain the result.', '(Source: appendix)']
    .map((text, i) => ({ text, pageNumber: 3, rawLine: i + 1 }));
  assert.deepEqual(readNumbered(rows).map(({ number, text }) => [number, text]), [
    [1, 'What changes? 2.75 units are recorded.'], [2, 'Explain the result.'],
  ]);
});

test('glossary geometry, assessment-family matching and unresolved keys', () => {
  const content = (text) => [{ pageNumber: 1, rawLines: text.split('\n').map((_, i) => i + 1), text }];
  const node = (id, type, title, text) => ({ id, type, title, content: content(text), children: [] });
  const input = {
    source: 'fixture.pdf',
    pages: [{
      pageNumber: 1, height: 200, rotation: 0,
      lines: [{ y: 38 }, { y: 72 }],
      items: [
        [75, 36, 'A movable cover that controls exposure.'],
        [10, 38, 'Shutter'], [65, 38, '-'],
        [12, 70, 'Focal length'], [65, 72, '-'],
        [75, 72, 'The distance to the focal plane.'],
      ].map(([x, y, str]) => ({ str, transform: [1, 0, 0, 1, x, 200 - y] })),
    }],
  };
  const result = buildLearning(input, { source: input.source, sections: [
    node('1', 'glossary', 'Glossary', 'First\nSecond'),
    node('2', 'assessment', 'Self-Assessment Questions – 1', '1 What controls exposure?'),
    node('3', 'assessment', 'Terminal Questions', '1 Describe the focal plane.'),
    node('4', 'answer_subsection', 'Self-Assessment Questions', '1. Shutter'),
    node('5', 'answer_subsection', 'Terminal Questions', 'Answer 1: The surface where an image forms. Refer 8.2'),
  ] });
  assert.deepEqual(result.definitions.map(({ term }) => term), ['Shutter', 'Focal length']);
  assert.deepEqual(result.definitions[0].source.evidence[0].rawItems, [1, 2, 3]);
  assert.equal(result.existingQuestions[0].answer.text, 'Shutter');
  assert.deepEqual(result.existingQuestions[1].flags, ['unresolved_answer_reference']);
});

test('practice deduplicates and withholds ambiguous or self-revealing prompts', () => {
  const review = [];
  const definitions = [
    ['Aperture', 'An opening through which light passes.'],
    ['aperture', 'An opening through which light passes'],
    ['Filter', 'A component that removes some wavelengths.'],
    ['Filters', 'A layer that selectively transmits radiation.'],
    ['Mirror', 'A mirror is a reflective surface.'],
    ['Film', 'A sheet with a light-sensitive coating.'],
    ['Plate', 'A sheet with a light-sensitive coating.'],
  ].map(([term, definition], id) => ({ id, term, definition }));
  const practice = makePractice(definitions, review);
  assert.equal(practice.flashcards.length, 1);
  assert.equal(practice.fillInTheBlanks[0].answer, 'Aperture');
  assert.equal(review.length, 5);
});

test('a named alias prevents reverse recall while keeping forward recall', () => {
  const entry = definitionPair('Image plane is known as the focal surface; that is, the surface where the image forms.');
  const review = [];
  const practice = makePractice([{ ...entry, id: 'd1' }], review);
  assert.equal(practice.flashcards.length, 1);
  assert.equal(practice.fillInTheBlanks.length, 0);
  assert.deepEqual(review[0].flags, ['named_alias_in_definition']);
});
