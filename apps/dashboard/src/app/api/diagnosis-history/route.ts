import { NextResponse, type NextRequest } from "next/server";
import { readDiagnosisHistory, saveDiagnosisHistoryRecord } from "@/data/diagnosis-history";

export async function GET() {
  const records = await readDiagnosisHistory();

  return NextResponse.json({ records });
}

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  try {
    const record = await saveDiagnosisHistoryRecord(body);

    return NextResponse.json({ record }, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid diagnosis history record." },
      { status: 400 }
    );
  }
}
