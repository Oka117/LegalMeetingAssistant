// // src/app/api/stt/whisper/route.ts
// import { NextResponse } from "next/server";

// export const runtime = "nodejs"; // ensure Node runtime, not edge

// function jsonError(message: string, status = 500, extra?: unknown) {
//   if (extra) console.error("[whisper]", extra);
//   return NextResponse.json({ error: message }, { status });
// }

// export async function POST(req: Request) {
//   try {
//     const form = await req.formData();
//     const file = form.get("file");

//     // We expect a Blob (from client FormData). No need to new File()
//     if (!(file instanceof Blob)) {
//       return jsonError("No file (Blob) received", 400);
//     }

//     // Build upstream form-data for OpenAI
//     const upstream = new FormData();
//     upstream.append("model", "whisper-1");
//     //  Append Blob directly with a filename; DO NOT set Content-Type manually
//     upstream.append("file", file, "audio.webm");

//     const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
//       method: "POST",
//       headers: {
//         Authorization: `Bearer ${process.env.OPENAI_API_KEY ?? ""}`,
//         //  Don't set Content-Type here; fetch will set the multipart boundary
//       },
//       body: upstream,
//     });

//     if (!res.ok) {
//       const text = await res.text().catch(() => "");
//       return jsonError(`Upstream ${res.status}: ${text}`, 502);
//     }

//     const data = await res.json();
//     const text = data?.text ?? "";
//     if (typeof text !== "string" || !text) {
//       return jsonError("No text returned from Whisper", 502, data);
//     }

//     return NextResponse.json({ text });
//   } catch (err: any) {
//     return jsonError(err?.message ?? "Server Error", 500, err);
//   }
// }
