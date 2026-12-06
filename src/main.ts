import { bangs } from "./bang";
import "./global.css";

function noSearchDefaultPageRender() {
  const app = document.querySelector<HTMLDivElement>("#app")!;
  app.innerHTML = `
    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh;">
      <div class="content-container">
        <h1>Und*ck</h1>
        <p><a href="/docs.html">Browse all bang shortcuts →</a></p>
        <p>DuckDuckGo's bang redirects are too slow. Add the following URL as a custom search engine to your browser. Enables <a href="https://duckduckgo.com/bang.html" target="_blank">all of DuckDuckGo's bangs.</a></p>
        <p><label for="search-url">Search URL</label></p>
        <div class="url-container"> 
          <input 
            type="text" 
            id="search-url"
            class="url-input"
            value=""
            readonly 
          />
          <button class="copy-button" aria-label="Copy search URL">
            <img src="/clipboard.svg" alt="Copy" />
          </button>
        </div>
        <p><label for="suggestions-url">Suggestions URL (optional)</label></p>
        <div class="url-container">
          <input id="suggestions-url" type="text" class="url-input" value="" readonly />
          <button class="copy-button" aria-label="Copy suggestions URL">
            <img src="/clipboard.svg" alt="Copy" />
          </button>
        </div>
        <p>Autocomplete sends partial queries to Google through Unduck. Bang searches are unchanged.</p>
      </div>
      <footer class="footer">
        <a href="https://gauravghosh.me" target="_blank" rel="noopener noreferrer">Gaurav Ghosh</a>
        •
        <a href="https://x.com/iamgauravghosh" target="_blank" rel="noopener noreferrer">twitter</a>
        •
        <a href="https://github.com/iamGauravGhosh/unduck" target="_blank">github</a>
      </footer>
    </div>
  `;

  const urls = [
    ["search-url", "/?q=%s"],
    ["suggestions-url", "/api/suggestions?q=%s"],
  ];

  for (const [id, path] of urls) {
    const urlInput = app.querySelector<HTMLInputElement>(`#${id}`)!;
    const copyButton = urlInput.parentElement!.querySelector<HTMLButtonElement>(".copy-button")!;
    const copyIcon = copyButton.querySelector("img")!;
    urlInput.value = `${window.location.origin}${path}`;

    copyButton.addEventListener("click", async () => {
      await navigator.clipboard.writeText(urlInput.value);
      copyIcon.src = "/clipboard-check.svg";

      setTimeout(() => {
        copyIcon.src = "/clipboard.svg";
      }, 2000);
    });
  }
}

const defaultBang = bangs.find((b) => b.t === "g");

function getBangredirectUrl() {
  const url = new URL(window.location.href);
  const query = url.searchParams.get("q")?.trim() ?? "";
  if (!query) {
    noSearchDefaultPageRender();
    return null;
  }

  const match = query.match(/!(\S+)/i);

  const bangCandidate = match?.[1]?.toLowerCase();
  const selectedBang = bangs.find((b) => b.t === bangCandidate) ?? defaultBang;

  // Remove the first bang from the query
  const cleanQuery = query.replace(/!\S+\s*/i, "").trim();

  // If the query is just `!gh`, use `github.com` instead of `github.com/search?q=`
  if (cleanQuery === "")
    return selectedBang ? `https://${selectedBang.d}` : null;

  // Format of the url is:
  // https://www.google.com/search?q={{{s}}}
  const searchUrl = selectedBang?.u.replace(
    "{{{s}}}",
    // Replace %2F with / to fix formats like "!ghr+t3dotgg/unduck"
    encodeURIComponent(cleanQuery).replace(/%2F/g, "/"),
  );
  if (!searchUrl) return null;

  // Default Google searches and !g should open the Web tab instead of All,
  // avoiding AI Overviews without changing any other bang destinations.
  if (selectedBang?.t === "g") {
    const googleUrl = new URL(searchUrl);
    googleUrl.searchParams.set("udm", "14");
    return googleUrl.toString();
  }

  return searchUrl;
}

function doRedirect() {
  const searchUrl = getBangredirectUrl();
  if (!searchUrl) return;
  window.location.replace(searchUrl);
}

doRedirect();
