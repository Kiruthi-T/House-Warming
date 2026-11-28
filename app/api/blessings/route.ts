
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

function getBlessingsFilePath(): string {
  const directPath = path.join(process.cwd(), "data", "blessings.json");
  if (existsSync(directPath)) return directPath;

  const frontendPath = path.join(process.cwd(), "frontend", "data", "blessings.json");
  if (existsSync(frontendPath)) return frontendPath;

  if (existsSync(path.join(process.cwd(), "frontend"))) {
    return frontendPath;
  }

  return directPath;
}

type Blessing = {
  id: string;
  name: string;
  message: string;
  approved?: boolean;
  createdAt: string;
};

async function readBlessings(): Promise<Blessing[]> {
  const filePath = getBlessingsFilePath();
  try {
    const content = await readFile(filePath, "utf8");
    const data = JSON.parse(content);

    return Array.isArray(data.blessings) ? data.blessings : [];
  } catch (error: unknown) {
    if (
      error &&
      typeof error === "object" &&
      ("code" in error && (error as { code: string }).code === "ENOENT" ||
       error instanceof SyntaxError)
    ) {
      return [];
    }
    console.error("Failed to read blessings:", error);
    throw error;
  }
}

export async function GET() {
  try {
    const blessings = await readBlessings();
    return NextResponse.json(blessings);
  } catch {
    return NextResponse.json(
      { error: "Unable to load blessings." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const name =
      typeof body.name === "string"
        ? body.name.trim().slice(0, 60)
        : "";

    const message =
      typeof body.message === "string"
        ? body.message.trim().slice(0, 500)
        : "";

    if (!message) {
      return NextResponse.json(
        { error: "Please enter a blessing." },
        { status: 400 }
      );
    }

    const blessings = await readBlessings();

    const newBlessing: Blessing = {
      id: randomUUID(),
      name: name || "A Well-Wisher",
      message,
      createdAt: new Date().toISOString(),
    };

    blessings.unshift(newBlessing);

    const filePath = getBlessingsFilePath();
    await mkdir(path.dirname(filePath), { recursive: true });

    await writeFile(
      filePath,
      JSON.stringify({ blessings }, null, 2),
      "utf8"
    );

    return NextResponse.json(newBlessing, { status: 201 });
  } catch (error) {
    console.error("Failed to save blessing:", error);

    return NextResponse.json(
      { error: "Unable to save your blessing." },
      { status: 500 }
    );
  }
}
