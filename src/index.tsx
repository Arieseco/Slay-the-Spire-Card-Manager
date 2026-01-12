import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { jsxRenderer } from "hono/jsx-renderer";
import "dotenv/config";
import homeRoute from "./routes/home";
import adminRoute from "./routes/admin";
import keywordsRoute from "./routes/keywords";
import cardVariantsRoute from "./routes/card-variants";

const app = new Hono();

app.use(
  "*",
  jsxRenderer(({ children }) => {
    return (
      <html lang="ja">
        <head>
          <meta charSet="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Slay the Spire Card Manager</title>
          {/* Material 3 (BeerCSS) */}
          <link
            href="https://cdn.jsdelivr.net/npm/beercss@3.7.10/dist/cdn/beer.min.css"
            rel="stylesheet"
          />
          <script
            type="module"
            src="https://cdn.jsdelivr.net/npm/beercss@3.7.10/dist/cdn/beer.min.js"
          ></script>
          <script
            type="module"
            src="https://cdn.jsdelivr.net/npm/material-dynamic-colors@1.1.2/dist/cdn/material-dynamic-colors.min.js"
          ></script>
        </head>
        <body className="light">
          <header>
            <nav>
              <h5 className="max">Slay the Spire Card Manager</h5>
            </nav>
          </header>
          <main className="responsive">{children}</main>
        </body>
      </html>
    );
  })
);

app.route("/", homeRoute);
app.route("/", adminRoute);
app.route("/", keywordsRoute);
app.route("/", cardVariantsRoute);

const port = 3000;
console.log(`Server is running on port ${port}`);

serve({
  fetch: app.fetch,
  port,
});