// What a docs page does in the browser, beside the header's theme and search. Every page
// reads without it: each control it works is hidden until it is here.
{
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];

  // ---------- A link from before the design was cut into pages still finds its section ----------

  const moved = $("#moved") && JSON.parse($("#moved").textContent);
  const follow = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (moved?.[id] && !document.getElementById(id)) location.replace(`${moved[id]}#${id}`);
  };
  follow();
  addEventListener("hashchange", follow);

  // ---------- On a small screen the header's row of sections scrolls: the one this page is in comes into view ----------

  const row = $(".top nav");
  const here = row?.querySelector("[aria-current]");
  if (here) row.scrollLeft += Math.max(0, here.getBoundingClientRect().right - row.getBoundingClientRect().right + 20);

  // ---------- Copy ----------

  for (const button of $$(".copy")) {
    const said = button.lastElementChild;
    button.hidden = false;
    button.addEventListener("click", async () => {
      const code = button.closest(".code").querySelector("code");
      try {
        await navigator.clipboard.writeText(code.textContent);
        said.textContent = "Copied";
      } catch {
        // The browser said no: the text is selected, for the reader to copy.
        getSelection().selectAllChildren(code);
        said.textContent = "Not copied: it is selected";
      }
      setTimeout(() => (said.textContent = "Copy"), 2500);
    });
  }

  // ---------- The lists beside a page: open where there is room, folded above it where not ----------

  const wide = matchMedia("(min-width: 64rem)");
  for (const list of $$("[data-fold]")) {
    const fit = () => (list.open = wide.matches);
    fit();
    wide.addEventListener("change", fit);
    list.addEventListener("click", (event) => !wide.matches && event.target.closest("a") && (list.open = false));
  }
  /** Scrolls a list, and not the page, so that a link in it is in view. */
  const reveal = (link) => {
    const box = link?.closest(".side, .toc");
    if (!box || !wide.matches) return;
    const [at, around] = [link.getBoundingClientRect(), box.getBoundingClientRect()];
    if (at.top < around.top || at.bottom > around.bottom) box.scrollTop += at.top - around.top - around.height / 2;
  };
  reveal($(".side [aria-current]"));

  // ---------- Which heading is in view ----------

  const spied = $$("[data-spy] a").map((link) => [link, document.getElementById(decodeURIComponent(link.hash.slice(1)))]);
  if (spied.length) {
    let waiting = false;
    // Folded above the page on a small screen, the list says which heading the page is at.
    const said = spied[0][0].closest("details")?.querySelector(".now");
    const see = () => {
      waiting = false;
      const bottom = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      const now = bottom ? spied.at(-1) : spied.findLast(([, heading]) => heading.getBoundingClientRect().top < innerHeight * 0.3);
      for (const one of spied) {
        if (one !== now) one[0].removeAttribute("aria-current");
        else if (!one[0].hasAttribute("aria-current")) {
          one[0].setAttribute("aria-current", "true");
          reveal(one[0]);
        }
      }
      // A step's name without its minutes, which stand in a line of their own in the list.
      const name = now ? (now[0].firstChild?.textContent ?? "") : "";
      if (said && said.textContent !== name) said.textContent = name;
    };
    addEventListener("scroll", () => !waiting && (waiting = requestAnimationFrame(see)), { passive: true });
    see();
  }

  // ---------- The contract between its two sides: point at a fact, and it is lit on all three ----------

  const trio = $(".trio");
  if (trio) {
    const said = $("#said");
    const told = JSON.parse($("#facts").textContent); // the build's own words, and the tool's
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    /** A person has pointed or pressed: nothing starts by itself after that. */
    let theirs = false;
    let busy = false;
    const pressed = () => {
      for (const button of $$(".fact, .facts .tab")) button.setAttribute("aria-pressed", String(button.dataset.f === trio.dataset.on));
    };
    /** Which space token each side has for the md padding. */
    const has = { code: "3", contract: "3", figma: "3" };
    const row = {
      code: $('.pane[data-side="code"] .row[data-f~="pad"]'),
      contract: $('.pane[data-side="contract"] .row[data-f~="pad"]'),
      figma: $('.layer [data-f="pad"]'),
    };
    const settle = () => {
      for (const one of [...Object.values(row), ...$$(".now [data-s]")]) one.removeAttribute("data-s");
    };
    const show = (fact) => {
      if (trio.dataset.on === fact) return;
      trio.dataset.on = fact;
      said.innerHTML = told.facts[fact];
      for (const token of said.querySelectorAll(".tok")) token.textContent = `space-${has.code}`;
      pressed();
      // What a run left colored says how the change went. Pointing elsewhere ends that.
      if (!busy && fact !== "pad") settle();
    };
    const point = (fact) => {
      theirs = true;
      said.setAttribute("role", "status");
      show(fact);
    };
    for (const part of $$(".trio [data-f]")) {
      const [fact] = part.dataset.f.split(" ");
      part.addEventListener("click", () => point(fact));
      part.addEventListener("focus", () => point(fact));
    }
    // A mouse points once it has really moved. A page scrolled under a resting mouse points at nothing,
    // and so ends nothing that was about to play.
    let was;
    trio.addEventListener("pointermove", (event) => {
      const moved = was && (was[0] !== event.screenX || was[1] !== event.screenY);
      was = [event.screenX, event.screenY];
      const part = moved && event.pointerType === "mouse" && !busy && event.target.closest("[data-f]");
      if (part) point(part.dataset.f.split(" ")[0]);
    });
    for (const tab of $$(".facts .tab")) tab.addEventListener("click", () => point(tab.dataset.f));

    // Where there is room for one fact at a time, the whole files are a press away.
    const whole = $(".between .files");
    whole.hidden = false;
    whole.firstElementChild.addEventListener("click", ({ currentTarget }) => {
      const all = trio.toggleAttribute("data-all");
      currentTarget.setAttribute("aria-pressed", String(all));
      currentTarget.textContent = all ? "Show one fact at a time" : "Show the whole files";
    });

    // One change, made on one side and carried to the other two by the command, in the tool's own lines.
    const out = $("#run");
    const wait = (ms) => (still ? Promise.resolve() : new Promise((done) => setTimeout(done, ms)));
    const put = (side, to, state) => {
      const from = has[side];
      has[side] = to;
      const at = row[side];
      if (side === "figma") {
        at.querySelector(".at-md .var").textContent = `space-${to}`;
        at.querySelector(".at-md .px").textContent = told.worth[to];
        trio.dataset.figma = to;
      } else {
        // The highlighter may have set the token's number apart: the last piece of text that has it is the one.
        const texts = document.createTreeWalker(at.querySelector("b"), NodeFilter.SHOW_TEXT);
        let last;
        while (texts.nextNode()) if (texts.currentNode.data.includes(from)) last = texts.currentNode;
        if (last) last.data = last.data.replace(from, to);
      }
      at.dataset.s = state;
      // Where the three files stand under each other, the same three values stand together by the command.
      const now = $(`.now [data-side="${side}"]`);
      now.dataset.s = state;
      now.lastElementChild.textContent = now.lastElementChild.textContent.replace(from, to);
      if (side === "code") for (const token of said.querySelectorAll(".tok")) token.textContent = `space-${to}`;
    };
    const print = (text, kind) => {
      const line = document.createElement("span");
      if (kind) line.className = kind;
      if (kind === "cmd") line.append(Object.assign(document.createElement("i"), { textContent: told.prompt }), ` ${text}`);
      else line.textContent = text;
      line.style.setProperty("--in", `${/^ */.exec(text)[0].length + 2}ch`);
      out.append(line);
    };
    const change = async (from) => {
      if (busy) return;
      busy = true;
      for (const button of $$(".change button")) button.disabled = true;
      // The picture turns to the value that is about to change.
      settle();
      if (trio.dataset.on !== "pad") show("pad");
      const was = has[from];
      const to = was === "3" ? "2" : "3";
      out.dataset.old = "";
      put(from, to, "changed");
      await wait(1100);
      out.replaceChildren();
      delete out.dataset.old;
      print(told.command, "cmd");
      await wait(520);
      for (const text of told.head) {
        print(text);
        await wait(150);
      }
      // The tool names the sides in this order, whichever one the change came from.
      for (const side of ["contract", "code", "figma"].filter((one) => one !== from)) {
        print(told.wrote[side].replace("{to}", to).replace("{from}", was));
        put(side, to, "written");
        await wait(620);
      }
      print(told.end, "ok");
      row[from].dataset.s = $(`.now [data-side="${from}"]`).dataset.s = "written";
      for (const button of $$(".change button")) button.disabled = false;
      busy = false;
    };
    const buttons = $(".change");
    buttons.hidden = false;
    for (const button of buttons.querySelectorAll("button")) {
      button.addEventListener("click", () => {
        theirs = true;
        out.setAttribute("role", "log");
        change(button.dataset.from);
      });
    }
    // Once, when the command line is in view and nobody has pointed yet: the change from code.
    // Not while the page's opening scene still plays in view: one thing moves at a time.
    if (!still) {
      const line = $(".cmdline");
      const opening = $("#hero-demo");
      let ready = false;
      let clear = !opening;
      const watching = new IntersectionObserver((seen) => {
        for (const one of seen) {
          if (one.target === line) ready = one.intersectionRatio > 0.98;
          else clear = one.intersectionRatio < 0.34;
        }
        if (!ready || !clear) return;
        watching.disconnect();
        // A reader who stopped the opening scene (site/hero/scenes.tsx keeps that) is shown nothing that starts by itself.
        try {
          if (localStorage.getItem("dsc-scenes") === "still") return;
        } catch {}
        setTimeout(() => !theirs && change("code"), 900);
      }, { threshold: [0, 0.34, 0.99] });
      watching.observe(line);
      if (opening) watching.observe(opening);
    }
  }

  // ---------- The four cases on the home page: each picture plays once as it comes into view ----------

  const shots = $$(".shot");
  if (shots.length && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const arriving = new IntersectionObserver((seen, watching) => {
      let nth = 0;
      for (const { target, isIntersecting } of seen) {
        if (!isIntersecting) continue;
        watching.unobserve(target);
        // Two that come into view together play a moment apart, in reading order.
        setTimeout(() => target.classList.remove("wait"), 110 * nth++);
      }
    }, { threshold: 0.3 });
    for (const shot of shots) {
      // Only what is still below the window waits: a picture already in view stays as it is.
      if (shot.getBoundingClientRect().top > innerHeight * 0.9) shot.classList.add("wait");
      arriving.observe(shot);
    }
  }

  // ---------- Three ways to start: the list chooses what the one stage plays ----------

  const pick = $(".chooser");
  if (pick) {
    const stage = pick.querySelector(".stagebox");
    const scene = pick.querySelector(".scene");
    const ways = [...pick.querySelectorAll(".way")];
    const beside = matchMedia("(min-width: 70rem)");
    const choose = (way) => {
      for (const other of ways) {
        const button = other.querySelector("button");
        other.classList.toggle("on", other === way);
        button.setAttribute("aria-expanded", String(other === way));
        // The open one stays open: pressing it again does nothing, and it says so.
        if (other === way) button.setAttribute("aria-disabled", "true");
        else button.removeAttribute("aria-disabled");
      }
      way.querySelector("h3").after(stage);
      // The scenes' own script (site/hero) watches this name: it plays that way, and says in words what it shows.
      scene.dataset.way = way.dataset.key;
    };
    for (const way of ways) {
      const button = way.querySelector("button");
      if (way.classList.contains("on")) button.setAttribute("aria-disabled", "true");
      button.addEventListener("click", () => {
        if (way.classList.contains("on")) return;
        const before = button.getBoundingClientRect().top;
        choose(way);
        // Under each other, the way that closes above the one pressed would pull it away: the page keeps it where it was.
        if (!beside.matches) scrollBy({ top: button.getBoundingClientRect().top - before, behavior: "instant" });
      });
    }
  }

  // ---------- The trailer: its parts, and what to do where it does not load ----------

  const film = $(".trailer video");
  if (film) {
    const parts = $$(".parts button");
    // Until it plays, the poster is the whole picture: one button over it, and no bar of controls across it.
    const play = Object.assign(document.createElement("button"), { type: "button", className: "play" });
    play.setAttribute("aria-label", "Play the trailer");
    const begin = (at) => {
      if (at !== undefined) film.currentTime = at;
      film.play();
    };
    play.addEventListener("click", () => begin());
    film.controls = false;
    film.after(play);
    film.addEventListener("play", () => ((film.controls = true), play.remove()), { once: true });
    if (parts.length) {
      $(".parts").hidden = false;
      for (const part of parts) part.addEventListener("click", () => begin(Number(part.dataset.at)));
      film.addEventListener("timeupdate", () => {
        const now = parts.findLast((part) => Number(part.dataset.at) <= film.currentTime);
        for (const part of parts) part === now ? part.setAttribute("aria-current", "true") : part.removeAttribute("aria-current");
      });
    }
    $(".trailer source").addEventListener("error", (event) => {
      const line = Object.assign(document.createElement("p"), { className: "missing", textContent: "The trailer did not load. " });
      line.append(Object.assign(document.createElement("a"), { href: event.target.src, textContent: "Open the video by itself" }));
      play.remove();
      film.replaceWith(line);
    });
  }

  // ---------- The decisions filter ----------

  const filter = $("#filter");
  if (filter) {
    const records = $$(".records li");
    filter.parentElement.hidden = false;
    filter.addEventListener("input", () => {
      const words = filter.value.toLowerCase().split(/\s+/).filter(Boolean);
      for (const record of records) record.hidden = !words.every((word) => record.textContent.toLowerCase().includes(word));
      $("#shown").textContent = words.length ? `${records.filter((record) => !record.hidden).length} of ${records.length}` : "";
    });
  }
}
