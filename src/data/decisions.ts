import type { ChapterId } from './types';

/** What Leonardo has decided or still has to. */
export interface Decisions {
  /** The nonprofit's tax number, shown in the footer and on Impact. */
  ein: string;
  /**
   * Giving, planned for 2027 (Leonardo, 2026-12-22). `open: true` brings back the Donate page, its
   * links in the header, footer and Contact, and the homepage's Give section; the launch gate then
   * asks for the other two.
   */
  donation: { open: boolean; processorUrl: string | null; amounts: number[] | null };
  /** Who answers visit and join requests in a chapter, when it is not the one line for everybody (null). */
  chapterContacts: Partial<Record<ChapterId, string>> | null;
}

export const decisions: Decisions = {
  ein: '39-5058788',
  donation: { open: false, processorUrl: null, amounts: null },
  chapterContacts: null,
};
