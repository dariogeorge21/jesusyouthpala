"use client";

const SAFE_DIGEST_REGEX = /^[a-zA-Z0-9_-]{1,32}$/;

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // Never expose error.message, error.stack, or internal details to users.
  const safeRef =
    typeof error?.digest === "string" && SAFE_DIGEST_REGEX.test(error.digest)
      ? error.digest
      : null;

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100svh",
          backgroundColor: "#F7F3EE",
          color: "#28241F",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
        }}
      >
        <main
          role="alert"
          style={{
            width: "100%",
            maxWidth: "30rem",
            backgroundColor: "#FFFCF8",
            border: "1px solid rgba(111, 78, 55, 0.2)",
            borderRadius: "24px",
            padding: "40px 32px",
            textAlign: "center",
            boxShadow: "0 18px 48px -20px rgba(111, 78, 55, 0.18)",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: "11px",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#6E655D",
            }}
          >
            Service Interrupted
          </p>
          <h1
            style={{
              margin: "16px 0 0",
              fontSize: "28px",
              lineHeight: 1.15,
              fontWeight: 500,
              color: "#28241F",
            }}
          >
            Something went wrong
          </h1>
          <p
            style={{
              margin: "16px 0 0",
              fontSize: "14px",
              lineHeight: 1.6,
              color: "#6E655D",
            }}
          >
            We could not load this page right now. Please try again in a moment.
          </p>
          {safeRef && (
            <p
              style={{
                margin: "16px 0 0",
                fontSize: "11px",
                color: "#8B8178",
              }}
            >
              Reference: {safeRef}
            </p>
          )}
          <div
            style={{
              marginTop: "28px",
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: "12px",
            }}
          >
            <button
              type="button"
              onClick={() => reset()}
              style={{
                minHeight: "44px",
                padding: "0 24px",
                borderRadius: "12px",
                border: "none",
                backgroundColor: "#6F4E37",
                color: "#FFFFFF",
                fontSize: "12px",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                cursor: "pointer",
              }}
            >
              Try Again
            </button>
            <a
              href="/"
              style={{
                minHeight: "44px",
                padding: "0 24px",
                borderRadius: "12px",
                border: "1px solid rgba(111, 78, 55, 0.25)",
                backgroundColor: "#F7F3EE",
                color: "#28241F",
                fontSize: "12px",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              Back to Home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
