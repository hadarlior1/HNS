import { render, screen, fireEvent } from "@testing-library/react";
import App from "../src/App";
import { allSteps, modules } from "../src/content/lessons";
import { normalize, searchCourse } from "../src/lib/search";
import { resetProgress } from "../src/lib/progress";

beforeEach(() => resetProgress());

// Content-agnostic (works in every episode): the query is the longest word of the last step's title.
const target = allSteps[allSteps.length - 1];
const word = target.title.split(/\s+/).sort((a, b) => b.length - a.length)[0].replace(/["'״׳:]/g, "");

describe("searchCourse", () => {
  it("ignores quote marks, niqqud and final letters", () => {
    expect(normalize('עו"ס')).toBe(normalize("עוס"));
    expect(normalize("שָׁלוֹם")).toBe("שלומ");
  });

  it("finds a step by a word of its title, title matches first", () => {
    const hits = searchCourse(modules, word);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.map((h) => h.stepId)).toContain(target.id);
    expect(normalize(hits[0].stepTitle)).toContain(normalize(word));
  });

  it("needs every typed word, and nothing for one letter", () => {
    expect(searchCourse(modules, `${word} קסםזזז`)).toEqual([]);
    expect(searchCourse(modules, "ו")).toEqual([]);
  });
});

describe("search dialog", () => {
  it("opens from the header, and a result jumps to its step", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "חיפוש" }));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: word } });
    const first = searchCourse(modules, word)[0];
    fireEvent.click(screen.getAllByRole("option")[0].querySelector("button")!);
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(first.stepTitle);
  });

  it("opens with Ctrl+K", () => {
    render(<App />);
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(screen.getByRole("searchbox")).toBeInTheDocument();
  });
});
