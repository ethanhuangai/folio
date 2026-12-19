import { promises as fs } from "node:fs";
import path from "node:path";
import { DEFAULT_TEMPLATES, normalizeTemplates, type NoteTemplate } from "./templates";

const DATA_DIR = path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "templates.json");

let queue: Promise<unknown> = Promise.resolve();

function serial<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(job, job);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function readTemplates(): Promise<NoteTemplate[]> {
  return serial(async () => {
    let text: string;
    try {
      text = await fs.readFile(FILE, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return DEFAULT_TEMPLATES.map((template) => ({ ...template }));
      }
      throw error;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error("data/templates.json is not valid JSON. Fix the file, then try again.");
    }
    const raw =
      parsed && typeof parsed === "object"
        ? (parsed as Record<string, unknown>).templates
        : parsed;
    return normalizeTemplates(raw);
  });
}

export function writeTemplates(templates: NoteTemplate[]): Promise<NoteTemplate[]> {
  return serial(async () => {
    const clean = normalizeTemplates(templates);
    await fs.mkdir(DATA_DIR, { recursive: true });
    const temp = `${FILE}.${process.pid}.${Date.now().toString(36)}.tmp`;
    try {
      await fs.writeFile(temp, `${JSON.stringify({ templates: clean }, null, 2)}\n`, "utf8");
      await fs.rename(temp, FILE);
    } catch (error) {
      await fs.rm(temp, { force: true }).catch(() => undefined);
      throw error;
    }
    return clean;
  });
}
