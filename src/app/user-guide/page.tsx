import type { Metadata } from "next";
import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import { Card } from "@/components/ui/surfaces";

export const metadata: Metadata = { title: "User Guide · Smart Syllabus & Revision Tracker" };

const shortcuts = [
  { label: "Upload", detail: "Import your PDF", href: "/upload" },
  { label: "Learn", detail: "Explore your topics", href: "/subjects" },
  { label: "Practise", detail: "Recall key concepts", href: "/practice" },
];

const sections = [
  ["Getting Started", "Choose Try Sample on Home to load predefined reading text, flashcards and fill-in-the-blank exercises into this browser’s IndexedDB and open My Subjects. The sample appears as Management · Sample. Download sample PDF is a separate action for getting the original synthetic document. Continue Learning appears on Home after you open study text. Upload Documents enters from the left and Browse My Subjects from the right, with motion reduced according to your system preference. The sidebar’s circled Info icon opens About, with a centered introduction and left-aligned developer details. The portfolio link opens in a new tab."],
  ["Uploading Documents", "Select an existing subject or create one, then enter subject remarks and choose Syllabus or Study notes. Choose a PDF with selectable text. The limits are 10 MB, 100 pages and 200,000 extracted characters. Scanned or locked PDFs need a selectable, unlocked copy. Check the detected chapters, topics and practice items before saving. You can edit the extraction and exclude practice items. Complex layouts and graphical formulas may need correction."],
  ["Organizing Subjects", "Open a subject to edit its name and remarks, add material or add a unit. Expand a unit to add, edit or delete topics. The Study Notes view lists imported study-note documents. Deleting a subject also deletes its related study data."],
  ["Reading & Focus Mode", "Choose Study chapter or Study beside a topic. Use Chapter contents or Previous and Next topic to move through the chapter. Focus reading mode hides chapter contents and reading controls while keeping the chapter identity and topic navigation available. My Notes stores your personal notes separately from the imported text. Resume reading on Home restores your latest section and approximate scroll position."],
  ["Practising Concepts", "Select a subject and chapter in Practice Studio or use Practise in the chapter workspace. Reveal or hide a flashcard answer. For fill-in-the-blank items, check your response against the saved wording. The comparison ignores case and spacing and measures a text match. Use Add practice item, Edit item or Delete item to manage your collection."],
  ["Planning Revision", "Choose a subject, one chapter or all chapters, and a preferred date. Duration is optional. Start, reschedule or remove a plan anytime. Export calendar downloads manual plans as all-day events in an .ics file. After revealing a flashcard, you can rate recall with Again, Hard, Medium or Easy to get a separate recommended revision date."],
  ["Understanding Learning Analytics", "Select a subject to see how many of its topics you have opened and how exploration is distributed across chapters. Opening a topic with study text counts once. The activity panel also counts distinct reading sections and flashcards, checked blank answers, and saved personal notes. These figures describe activity."],
  ["Data & Privacy", "PDFs are processed locally. Your reviewed text, notes, practice, activity and plans stay in this browser, and raw PDFs are discarded after processing. Data Management shows an estimate of stored records and lets you delete an individual subject. After you type DELETE, Reset All Data clears study materials and all learning progress, including the sample. Choose Try Sample to add a fresh copy afterward. Clearing browser site data may remove your study materials."],
];

export default function Page() {
  return (
    <div className="grid gap-6">
      <header><h1>User Guide</h1><p className="mt-3 text-muted-copy">Get started and explore the study tools.</p></header>
      <nav aria-label="Guide shortcuts" className="grid gap-4 sm:grid-cols-3">
        {shortcuts.map(({ label, detail, href }) => (
          <Link href={href} key={href} className="grid gap-2 rounded-2xl border border-line bg-study-blue p-5 hover:border-accent">
            <span className="text-xl font-semibold">{label}</span>
            <span className="text-sm text-muted-copy">{detail}</span>
          </Link>
        ))}
      </nav>
      <Card>
        <div className="w-full min-w-0">
          <h2>Explore the guide</h2>
          <div className="mt-3 divide-y divide-line">
            {sections.map(([title, text]) => (
              <details className="group" key={title}>
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-sm py-3 pr-1 font-medium [&::-webkit-details-marker]:hidden">
                  {title}
                  <Plus size={18} aria-hidden="true" className="shrink-0 text-accent group-open:hidden" />
                  <Minus size={18} aria-hidden="true" className="hidden shrink-0 text-accent group-open:block" />
                </summary>
                <p className="max-w-[75ch] pb-4 pr-3">{text}</p>
              </details>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
