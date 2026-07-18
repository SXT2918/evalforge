import {
  allowedLiveModels,
  compareOpenAIModels,
  LiveProviderError,
} from "@/lib/live-evaluator";
import type { LiveModelId } from "@/lib/live-types";

export const dynamic = "force-dynamic";

const responseHeaders = {
  "cache-control": "no-store, max-age=0",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
};

type LiveRunRequest = {
  provider?: string;
  apiKey?: string;
  baselineModel?: string;
  candidateModel?: string;
};

function errorResponse(error: string, status: number) {
  return Response.json(
    { error },
    { status, headers: responseHeaders },
  );
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 12_000) {
    return errorResponse("This request is larger than EvalForge allows.", 413);
  }

  let body: LiveRunRequest;
  try {
    const rawBody = await request.text();
    if (rawBody.length > 12_000) {
      return errorResponse("This request is larger than EvalForge allows.", 413);
    }
    body = JSON.parse(rawBody) as LiveRunRequest;
  } catch {
    return errorResponse("The request body must be valid JSON.", 400);
  }

  if (body.provider !== "openai") {
    return errorResponse("Choose OpenAI as the model provider.", 400);
  }

  const apiKey = body.apiKey?.trim() ?? "";
  if (apiKey.length < 20 || apiKey.length > 512) {
    return errorResponse("Enter a valid OpenAI API key.", 400);
  }

  if (
    !allowedLiveModels.includes(body.baselineModel as LiveModelId) ||
    !allowedLiveModels.includes(body.candidateModel as LiveModelId)
  ) {
    return errorResponse("Choose models from the available OpenAI list.", 400);
  }

  if (body.baselineModel === body.candidateModel) {
    return errorResponse("Choose two different models to compare.", 400);
  }

  try {
    const result = await compareOpenAIModels(
      apiKey,
      body.baselineModel as LiveModelId,
      body.candidateModel as LiveModelId,
    );
    return Response.json(result, { headers: responseHeaders });
  } catch (error) {
    if (error instanceof LiveProviderError) {
      return errorResponse(error.message, error.status);
    }
    return errorResponse(
      "The live comparison could not finish. Your key and partial results were not saved.",
      500,
    );
  }
}
