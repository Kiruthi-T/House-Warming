
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const filePath = path.join(process.cwd(), "data", "blessings.json");

type Blessing = {
  id: string;
  name: string;
  message: string;
  approved: boolean;
  createdAt: string;
};

async function readBlessings(): Promise<Blessing[]> {
  const raw = await readFile(filePath, "utf8");
  const data = JSON.parse(raw);
  return Array.isArray(data.blessings) ? data.blessings : [];
}

export async function GET() {
  try {
    const blessings = await readBlessings();
    return NextResponse.json(
      blessings.filter((item) => item.approved).map(({ id, name, message, createdAt }) => ({
        id, name, message, createdAt
      }))
    );
  } catch {
    return NextResponse.json(
      { error: "Could not load blessings." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 60) : "";
    const message = typeof body.message === "string"
      ? body.message.trim().slice(0, 500)
      : "";

    if (!message) {
      return NextResponse.json(
        { error: "Please enter a blessing." },
        { status: 400 }
      );
    }

    const blessings = await readBlessings();

    blessings.push({
      id: randomUUID(),
      name,
      message,
      approved: false,
      createdAt: new Date().toISOString()
    });

    await writeFile(
      filePath,
      JSON.stringify({ blessings }, null, 2),
      "utf8"
    );

    return NextResponse.json({
      success: true,
      message: "Your blessing was submitted for approval."
    }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Could not save your blessing." },
      { status: 500 }
    );
  }
}
