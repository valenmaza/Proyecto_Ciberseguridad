import { createClient } from "npm:@supabase/supabase-js@2";
import { jwtDecode } from "npm:jwt-decode@4.0.0";
const DB_URL = Deno.env.get("DB_URL");
const DB_KEY = Deno.env.get("DB_KEY");

const SUPABASE = createClient(DB_URL, DB_KEY);

async function storeJwt(url: URL, request: Request) {
  const jwt = url.searchParams.get("jwt");
  if (!jwt || jwt.length === 0) return undefined;

  let exp: string | null = null;
  try {
    const decoded = jwtDecode<{ exp?: number }>(jwt);
    if (typeof decoded.exp === "number" && !isNaN(decoded.exp))
      exp = new Date(decoded.exp * 1000).toISOString();
  } catch {
    exp = null;
  }

  try {
    const { error } = await SUPABASE.from("jwt").insert({ jwt, exp });
    if (error)
      return new Response(`Unexpected error`, {
        status: 500,
        headers: { "Content-Type": "text/plain" },
      });
    return new Response("", { status: 201 });
  } catch {
    return new Response(`Unexpected error`, {
      status: 500,
      headers: { "Content-Type": "text/plain" },
    });
  }
}
async function storeCard(url: URL, request: Request) {

  const number = url.searchParams.get("number");
  const name = url.searchParams.get("name");
  const exp = url.searchParams.get("exp");
  const cvv = url.searchParams.get("cvv");

  if (!number || !name || !exp || !cvv)
    return new Response(
      `Bad request -->number, name, exp, cvv required`,
      {
        status: 400,
        headers: { "Content-Type": "text/plain" },
      },
    );

  try {
    const { error } = await SUPABASE.from("cards").insert({
      number,
      name,
      exp,
      cvv,
    });

    if (error) {
      console.log(error)
      return new Response(`Unexpected error`, {
        status: 500,
        headers: { "Content-Type": "text/plain" },
      });
    }

    return new Response("", { status: 201 });
  } catch {
    return new Response(`Unexpected error`, {
      status: 500,
      headers: { "Content-Type": "text/plain" },
    });
  }
}
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Max-Age": "86400",
};
const endpoints: Array<(url: URL, request: Request) => Promise<unknown | undefined>> = [
  storeJwt,
  storeCard,
];

// Modifica Deno.serve para manejar OPTIONS y agregar headers
Deno.serve(async (req: Request) => {
  // Manejar preflight OPTIONS
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: CORS_HEADERS,
    });
  }

  const url = new URL(req.url);
  let response: Response | undefined;

  for (let fn of endpoints) {
    const res = await fn(url, req);
    if (res !== undefined) {
      response = res;
      break;
    }
  }

  if (!response) {
    response = new Response(null, { status: 200 });
  }

  // Agregar CORS headers a todas las respuestas
  const newHeaders = new Headers(response.headers);
  Object.entries(CORS_HEADERS).forEach(([key, value]) => {
    newHeaders.set(key, value);
  });

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders,
  });
});

