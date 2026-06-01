import { execFile, type ExecException } from "node:child_process";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const execFileAsync = promisify(execFile);

const projectRoot = new URL("..", import.meta.url).pathname;
const cliPath = join(projectRoot, "dist", "cli.js");

async function runCli(args: string[]): Promise<{ stdout: string; stderr: string }> {
  const { stdout, stderr } = await execFileAsync(process.execPath, [cliPath, ...args], {
    cwd: projectRoot,
    encoding: "utf8",
  });
  return { stdout, stderr };
}

async function runCliFailure(
  args: string[],
): Promise<{ code: number | null; stdout: string; stderr: string }> {
  try {
    await runCli(args);
  } catch (error) {
    const execError = error as ExecException & { stdout: string; stderr: string };
    return {
      code: execError.code ?? null,
      stdout: execError.stdout,
      stderr: execError.stderr,
    };
  }
  throw new Error("Expected CLI to fail");
}

describe("tidy-md CLI", () => {
  let tempDir: string;

  beforeAll(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "tidy-md-cli-"));
  });

  it("prints formatted markdown to stdout", async () => {
    const inputPath = join(tempDir, "sample.md");
    await writeFile(inputPath, "hello   world   \n", "utf8");
    const { stdout } = await runCli([inputPath]);
    expect(stdout).toBe("hello world\n");
  });

  it("writes formatted markdown in place when --in-place is set", async () => {
    const inputPath = join(tempDir, "inplace.md");
    await writeFile(inputPath, "foo    bar   \n", "utf8");
    await runCli(["--in-place", inputPath]);
    const written = await readFile(inputPath, "utf8");
    expect(written).toBe("foo bar\n");
  });

  it("honors --width for wrapping", async () => {
    const inputPath = join(tempDir, "wrap.md");
    const longLine = "one two three four five six seven eight nine";
    await writeFile(inputPath, `${longLine}\n`, "utf8");
    const { stdout } = await runCli(["--width", "20", inputPath]);
    expect(stdout).toContain("one two three four\n");
  });

  it("rejects non-numeric --width values without a stack trace", async () => {
    const inputPath = join(tempDir, "invalid-width.md");
    await writeFile(inputPath, "hello world\n", "utf8");
    const result = await runCliFailure(["--width", "abc", inputPath]);
    expect(result.code).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toBe("tidy-md: --width requires a numeric argument\n");
  });
});
