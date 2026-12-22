import type { ImportDraft } from "../../types/imported-material";

// Prepared using extractPdf and buildImportDraft on public/samples/sample-management-notes.pdf.
// PDF SHA-256: e8414f138fd1585a717621fa8112af45ed32c575d87fd707aed1c29983449124
export const sampleManagementDraft = {
  "fileName": "sample-management-notes.pdf",
  "pages": [
    {
      "pageNumber": 1,
      "pageLabel": null
    },
    {
      "pageNumber": 2,
      "pageLabel": null
    }
  ],
  "chapters": [
    {
      "key": "p1-l1",
      "title": "Chapter 1: Introduction to Management",
      "text": "",
      "sourcePages": [
        1
      ],
      "topics": [
        {
          "key": "p1-l2",
          "title": "Topic 1: Meaning of Management",
          "text": "Management is the process of planning, organizing,\nstaffing, directing and controlling organizational\nresources to achieve predetermined objectives.\n\nEfficiency means completing tasks with minimum\nresource consumption.\n\nEffectiveness means achieving the desired objectives.",
          "sourcePages": [
            1
          ]
        },
        {
          "key": "p1-l9",
          "title": "Topic 2: Functions of Management",
          "text": "Planning involves determining objectives and deciding\nfuture courses of action.\n\nOrganizing involves arranging resources and assigning\nresponsibilities.\n\nStaffing involves recruiting and developing employees.\n\nDirecting involves guiding and motivating employees.\n\nControlling involves comparing actual performance\nwith planned performance and taking corrective action.",
          "sourcePages": [
            1
          ]
        }
      ]
    },
    {
      "key": "p2-l1",
      "title": "Chapter 2: Decision Making",
      "text": "",
      "sourcePages": [
        2
      ],
      "topics": [
        {
          "key": "p2-l2",
          "title": "Topic 1: Types of Decisions",
          "text": "Programmed decisions are routine decisions based on\nestablished rules and procedures.\n\nNon-programmed decisions address new or unusual\nproblems that require individual judgment.",
          "sourcePages": [
            2
          ]
        }
      ]
    }
  ],
  "practice": [
    {
      "key": "flashcard-1",
      "sectionKey": "p1-l2",
      "kind": "flashcard",
      "prompt": "Define Management.",
      "answer": "the process of planning, organizing, staffing, directing and controlling organizational resources to achieve predetermined objectives.",
      "sourcePages": [
        1
      ],
      "answerSourcePages": [
        1
      ],
      "included": true,
      "flags": []
    },
    {
      "key": "flashcard-2",
      "sectionKey": "p1-l2",
      "kind": "flashcard",
      "prompt": "Define Efficiency.",
      "answer": "completing tasks with minimum resource consumption.",
      "sourcePages": [
        1
      ],
      "answerSourcePages": [
        1
      ],
      "included": true,
      "flags": []
    },
    {
      "key": "flashcard-3",
      "sectionKey": "p1-l2",
      "kind": "flashcard",
      "prompt": "Define Effectiveness.",
      "answer": "achieving the desired objectives.",
      "sourcePages": [
        1
      ],
      "answerSourcePages": [
        1
      ],
      "included": true,
      "flags": []
    },
    {
      "key": "fill-in-the-blank-4",
      "sectionKey": "p1-l2",
      "kind": "fill-in-the-blank",
      "prompt": "Term: ____\nDefinition: the process of planning, organizing, staffing, directing and controlling organizational resources to achieve predetermined objectives.",
      "answer": "Management",
      "sourcePages": [
        1
      ],
      "answerSourcePages": [
        1
      ],
      "included": true,
      "flags": []
    },
    {
      "key": "fill-in-the-blank-5",
      "sectionKey": "p1-l2",
      "kind": "fill-in-the-blank",
      "prompt": "Term: ____\nDefinition: completing tasks with minimum resource consumption.",
      "answer": "Efficiency",
      "sourcePages": [
        1
      ],
      "answerSourcePages": [
        1
      ],
      "included": true,
      "flags": []
    },
    {
      "key": "fill-in-the-blank-6",
      "sectionKey": "p1-l2",
      "kind": "fill-in-the-blank",
      "prompt": "Term: ____\nDefinition: achieving the desired objectives.",
      "answer": "Effectiveness",
      "sourcePages": [
        1
      ],
      "answerSourcePages": [
        1
      ],
      "included": true,
      "flags": []
    }
  ],
  "notices": []
} satisfies ImportDraft;
