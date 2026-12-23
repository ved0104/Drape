"use client";
import { signOut } from "next-auth/react";
import { send } from "../controls";
import { useState, useEffect, useRef } from "react";
import {
  Heart,
  Search,
  Plus,
  SlidersHorizontal,
  ArrowDownUp,
  ChevronDown,
  Shirt,
  LayoutGrid,
  Glasses,
  SportShoe,
  X,
  Check,
  Shuffle,
  Sparkles,
  CloudUpload,
  LockKeyhole,
  Images,
  Trash2,
  Bookmark,
  Layers,
  Camera,
  LogOut,
  Menu,
} from "lucide-react";
type Item = {
  image?: string;
  id?: string;
  name: string;
  kind: string;
  cat?: string;
  note?: string;
  color?: string;
  fav?: boolean;
  sample?: number;
  ids?: string[];
  hide?: boolean;
};
const cats = [
  "Tops",
  "Bottoms",
  "Outerwear",
  "Shoes",
  "Accessories",
  "Dresses",
];
const pages = ["Wardrobe", "Style Studio", "Outfits", "Inspiration"];
const samples: Item[] = [
  [
    "Suede Bomber Jacket",
    "Outerwear",
    "Chocolate",
    "Soft suede finish with a pointed collar and elasticated hem.",
  ],
  [
    "Relaxed Fit Jeans",
    "Bottoms",
    "Washed blue",
    "Straight, wide legs with a soft faded wash.",
  ],
  [
    "Knit Polo Shirt",
    "Tops",
    "Ivory",
    "Open collar and textured short sleeves.",
  ],
  [
    "Retro Sneakers",
    "Shoes",
    "White",
    "Low profile with black stripes and a gum sole.",
  ],
  [
    "Utility Overshirt",
    "Outerwear",
    "Olive",
    "Structured cotton with two flap pockets.",
  ],
  [
    "Pleated Trousers",
    "Bottoms",
    "Black",
    "A relaxed leg and defined front pleats.",
  ],
  [
    "Striped Oxford Shirt",
    "Tops",
    "Sky blue",
    "A fine stripe and a button-down collar.",
  ],
  [
    "Tortoise Sunglasses",
    "Accessories",
    "Brown",
    "Classic frames with tinted green lenses.",
  ],
  [
    "Cable Knit Sweater",
    "Tops",
    "Burgundy",
    "Chunky braids with ribbed trims.",
  ],
].map(([name, cat, color, note], sample) => ({
  name,
  cat,
  color,
  note,
  sample,
  id: "s" + sample,
  kind: "piece",
  fav: [0, 2, 7].includes(sample),
}));
const colors: Record<string, string> = {
  Chocolate: "#55392d",
  "Washed blue": "#8098af",
  Ivory: "#e8dfc6",
  White: "#fff",
  Olive: "#636644",
  Black: "#242425",
  "Sky blue": "#abc5ea",
  Brown: "#80503c",
  Burgundy: "#722232",
  Red: "#ba4138",
  Yellow: "#dfb634",
  Green: "#53835c",
  Blue: "#39599c",
  Purple: "#7356a0",
  Pink: "#da96ad",
  Orange: "#d57e3b",
  Grey: "#979897",
  Beige: "#d2bd9b",
  Navy: "#243953",
};
function Hanger() {
  return (
    <svg
      width="36"
      height="36"
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d="M14 10a4 4 0 1 1 6 3.45Q18 14 18 17L3 26Q1 28 5 28H31Q35 28 33 26L18 17" />
    </svg>
  );
}
function Garment({ i }: { i: number }) {
  const Icon = [LayoutGrid, Shirt, null, null, SportShoe, Glasses, null, Heart][
    i
  ];
  return Icon ? (
    <Icon />
  ) : (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
    >
      <path
        d={
          i === 2
            ? "M6 3h12l2 18h-6L12 9l-2 12H4L6 3zm0 3h12"
            : i === 3
              ? "M9 3h6l5 3 2 13-4 1-1-10v11H7V10L6 20l-4-1L4 6l5-3 3 5 3-5M12 8v13"
              : "M9 2l3 4 3-4 2 5-2 3 5 11H4l5-11-2-3z"
        }
      />
    </svg>
  );
}
function src(x: Item) {
  if (x.image) return x.image;
  return x.sample != null ? "/item" + x.sample + ".webp" : "/api?image=" + x.id;
}
async function post(
  action: string,
  x?: Item,
  file?: Blob,
  extra?: string[],
  items?: string,
) {
  if (location.pathname === "/demo") {
    if (!x || !["save", "delete"].includes(action))
      throw Error("Sign in to use this feature.");
    const entries: Item[] = JSON.parse(
      sessionStorage.getItem("drape-demo") || "[]",
    );
    const item = { ...x, id: x.id || crypto.randomUUID(), name: x.name.trim() };
    if (file)
      item.image = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(Error("Cannot read image."));
        reader.readAsDataURL(file);
      });
    const updated = entries.filter((t) => t.id !== item.id);
    if (action === "save") updated.unshift(item);
    try {
      sessionStorage.setItem("drape-demo", JSON.stringify(updated));
    } catch {
      throw Error("Demo storage full. Remove a photo or sign in.");
    }
    return item;
  }
  const f = new FormData();
  f.set("action", action);
  if (x) {
    if (x.id && !x.id.startsWith("s")) f.set("id", x.id);
    f.set("data", JSON.stringify(x));
  }
  if (file) f.set("file", file, "image.jpg");
  extra?.forEach((id) => f.append("refs", id));
  if (items) f.set("items", items);
  const r = await fetch("/api", {
    method: "POST",
    body: f,
    headers: { "x-drape": "1" },
  });
  const d = await r.json();
  if (!r.ok) throw Error(d.error);
  return d;
}
async function resize(file: Blob) {
  const im = await createImageBitmap(file),
    c = document.createElement("canvas"),
    s = Math.min(1, 1200 / Math.max(im.width, im.height));
  c.width = im.width * s;
  c.height = im.height * s;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(im, 0, 0, c.width, c.height);
  im.close();
  const pixels = ctx.getImageData(0, 0, c.width, c.height).data;
  const votes: Record<string, number> = {};
  for (let i = 2; i <= 8; i++)
    for (let j = 2; j <= 8; j++) {
      const offset =
        4 *
        (Math.floor((c.height * i) / 10) * c.width +
          Math.floor((c.width * j) / 10));
      const [r, g, b] = pixels.subarray(offset, offset + 3);
      function diff(k: string) {
        const v = parseInt(colors[k].slice(1), 16);
        return Math.hypot(r - (v >> 16), g - ((v >> 8) & 255), b - (v & 255));
      }
      const shade = Object.keys(colors).sort((a, b) => diff(a) - diff(b))[0];
      votes[shade] = (votes[shade] || 0) + 1 / (1 + Math.hypot(i - 5, j - 5));
    }
  const color = Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0];
  return {
    color,
    file: await new Promise<Blob>((resolve) =>
      c.toBlob((b) => resolve(b!), "image/jpeg", 0.83),
    ),
  };
}
const types = [
  ["T-shirt", "Polo", "Shirt", "Sweater", "Blouse", "Hoodie"],
  ["Jeans", "Shorts", "Trousers", "Skirt"],
  ["Jacket", "Coat", "Blazer", "Overshirt"],
  ["Sneakers", "Boots", "Loafers", "Sandals"],
  ["Bag", "Watch", "Belt", "Sunglasses", "Hat", "Scarf", "Jewelry"],
  ["Dress", "Jumpsuit"],
];
function describe(d: Item, kind: string) {
  const tip = [
    "Pair with straight trousers or denim.",
    "Add a simple top and low-profile shoes.",
    "Layer over a lightweight top.",
    "Try with cropped trousers to show the silhouette.",
    "Use as an accent with a neutral base.",
    "Pair with minimal accessories.",
  ][cats.indexOf(d.cat!)];
  return {
    ...d,
    name: [d.color, kind].join(" ").trim(),
    note:
      kind + " in " + (d.color || "a neutral shade").toLowerCase() + ". " + tip,
  };
}
export default function Wardrobe({ preview = false }: { preview?: boolean }) {
  const [account, A] = useState<{
      credits: number;
      name?: string;
      email?: string;
      error?: string;
      admin?: boolean;
      ai?: boolean;
      [key: string]: unknown;
    }>({ credits: 0 }),
    [records, R] = useState<Item[]>([]),
    [page, P] = useState(0),
    [cat, C] = useState("All"),
    [query, Q] = useState(""),
    [color, F] = useState(""),
    [sort, S] = useState("Newest first"),
    [modal, M] = useState(""),
    [draft, D] = useState<Item>({ name: "", kind: "piece" }),
    [photo, B] = useState<Blob>(),
    [url, U] = useState(""),
    [queue, T] = useState<File[]>([]),
    [chosen, L] = useState<Item[]>([]),
    [busy, W] = useState(""),
    [message, N] = useState(""),
    [vibe, V] = useState("Everyday"),
    [social, J] = useState<string[]>([]),
    [menu, G] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function tell(t: string) {
    N(t);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => N(""), 4200);
  }
  useEffect(() => {
    if (preview) {
      Promise.resolve()
        .then(() => {
          R(JSON.parse(sessionStorage.getItem("drape-demo") || "[]"));
          A({ name: "Guest", credits: 0 });
        })
        .catch(() => tell("Enable browser storage to use the demo."));
      return;
    }
    fetch("/api")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) {
          A({ credits: 0, error: d.error });
          return;
        }
        A(d);
        R(d.records || []);
      })
      .catch(() =>
        A({
          credits: 0,
          error: "Could not load your wardrobe. Refresh to retry.",
        }),
      );
  }, [preview]);
  useEffect(() => {
    if (!photo) return;
    const u = URL.createObjectURL(photo);
    const frame = requestAnimationFrame(() => U(u));
    return () => {
      cancelAnimationFrame(frame);
      URL.revokeObjectURL(u);
    };
  }, [photo]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) {
        M("");
        G(false);
      }
    };
    window.addEventListener("keydown", key);
    document.body.style.overflow = modal ? "hidden" : "";
    return () => window.removeEventListener("keydown", key);
  }, [modal, busy]);
  const prefs = records.find((x) => x.kind === "prefs") || {
    kind: "prefs",
    name: account.name || "My profile",
    hide: false,
  };
  const real = records.filter((x) => x.kind === "piece" && x.sample == null),
    demo = !real.length && !prefs.hide;
  const pieces = demo
    ? samples.map((s) => records.find((x) => x.sample === s.sample) || s)
    : real;
  const refs = records.filter((x) => x.kind === "ref"),
    looks = records.filter((x) => x.kind === "look");
  const key = (x: Item) => (x.sample != null ? "s" + x.sample : x.id!);
  const resolve = (id: string) =>
    [...records, ...samples].find((x) => key(x) === id);
  const shown = pieces.filter(
    (x) =>
      (cat === "All" || (cat === "Favorites" ? x.fav : x.cat === cat)) &&
      (!color || x.color === color) &&
      [x.name, x.cat, x.color, x.note]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  if (sort === "Name A–Z") shown.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "Oldest first") shown.reverse();
  if (sort === "Favorites first")
    shown.sort((a, b) => Number(!!b.fav) - Number(!!a.fav));
  const selected = (x: Item) => chosen.some((y) => key(y) === key(x));
  function toggle(x: Item) {
    L(selected(x) ? chosen.filter((y) => key(y) !== key(x)) : [...chosen, x]);
  }
  function reset() {
    C("All");
    Q("");
    F("");
  }
  function go(i: number) {
    B(undefined);
    T([]);
    P(i);
    reset();
    M("");
    G(false);
    window.scrollTo(0, 0);
  }
  async function work(label: string, fn: () => Promise<void>) {
    if (busy) return;
    W(label);
    try {
      await fn();
    } catch (e) {
      tell(e instanceof Error ? e.message : "Please try again.");
    } finally {
      W("");
    }
  }
  async function save(x: Item, file?: Blob) {
    const y: Item = await post("save", x, file);
    R((old) =>
      old.some((t) => t.id === y.id)
        ? old.map((t) => (t.id === y.id ? y : t))
        : [y, ...old],
    );
    return y;
  }
  function add(kind = "piece") {
    T([]);
    B(undefined);
    D({ kind, name: "", cat: kind === "piece" ? "Tops" : "" });
    M("Add photos");
  }
  async function pick(files: File[], kind = draft.kind) {
    if (!files.length) return;
    const { file, color } = await resize(files[0]);
    T(files.slice(1));
    B(file);
    D({
      name: kind === "piece" ? "" : "Style reference",
      cat: kind === "piece" ? "Tops" : "",
      kind,
      color,
    });
    M("Add photos");
  }
  function edit(x: Item) {
    B(undefined);
    T([]);
    D(x);
    M(
      x.kind === "ref"
        ? "Inspiration"
        : x.kind === "look"
          ? "Outfit"
          : "Piece details",
    );
  }
  function suggest(random: () => number) {
    const favorite = refs[0]?.color;
    const list = cats.map(
      (c) =>
        pieces
          .filter((x) => x.cat === c)
          .map((x) => ({
            x,
            score:
              random() +
              Number(x.color === favorite && !!favorite) * 0.65 +
              Number(!!x.fav) * 0.18 +
              Math.min(
                0.5,
                refs.filter((y) => y.color === x.color).length * 0.15,
              ) +
              Number(
                (vibe === "Smart casual"
                  ? /shirt|pleat|polo|loafer/
                  : vibe === "Weekend"
                    ? /jeans|sneaker|tee/
                    : /xyz/
                ).test(x.name.toLowerCase()),
              ) *
                0.85,
          }))
          .sort((a, b) => b.score - a.score)[0]?.x,
    );
    const [top, bottom, outer, shoe, acc, dress] = list;
    L(
      [
        ...(dress && (!top || !bottom || random() < 0.3)
          ? [dress]
          : [top, bottom]),
        shoe,
        vibe !== "Weekend" && outer,
        acc,
      ].filter(Boolean) as Item[],
    );
  }
  const title = ["My wardrobe", "Style studio", "Saved outfits", "Inspiration"][
    page
  ];
  const mainButton = (
    <button
      className="primary"
      onClick={() => (page === 2 ? go(1) : add(page === 3 ? "ref" : "piece"))}
    >
      <Plus />
      {["Add item", "Add item", "Create outfit", "Add inspiration"][page]}
    </button>
  );
  const group = ["All", ...cats, "Favorites"];
  const categories = (
    <div className="tools">
      <div className="chips">
        {group.map((c, i) => (
          <button
            key={c}
            className={cat === c ? "active" : ""}
            onClick={() => C(c)}
          >
            <Garment i={i} />
            {c}
          </button>
        ))}
      </div>
      <div className="row">
        <button className={color ? "active" : ""} onClick={() => M("Filters")}>
          <SlidersHorizontal />
          Filter{color ? " (1)" : ""}
        </button>
        <button title={sort} aria-label="Sort" onClick={() => M("Sort by")}>
          <ArrowDownUp />
        </button>
      </div>
    </div>
  );
  const grid = (
    <div className="grid">
      {shown.map((x) => (
        <article key={key(x)}>
          <button
            className="card"
            onClick={() => (page === 1 ? toggle(x) : edit(x))}
          >
            <div
              className={"photo " + (page === 1 && selected(x) ? "picked" : "")}
            >
              <img loading="lazy" src={src(x)} alt={x.name} />
            </div>
            <strong>{x.name}</strong>
            <small>
              <i style={{ background: colors[x.color!] || "#ddd" }} />
              {x.color || "Unspecified"}
              <b>·</b>
              {x.cat}
            </small>
          </button>
          <button
            aria-label={page === 1 ? "Select " + x.name : "Favorite " + x.name}
            className={"heart " + (page === 1 && selected(x) ? "active" : "")}
            onClick={() =>
              page === 1
                ? toggle(x)
                : work("Saving", async () => {
                    await save({ ...x, fav: !x.fav });
                  })
            }
          >
            {page === 1 ? (
              selected(x) ? (
                <Check />
              ) : (
                <Plus />
              )
            ) : (
              <Heart fill={x.fav ? "currentColor" : "none"} />
            )}
          </button>
        </article>
      ))}
    </div>
  );
  if (account.error)
    return (
      <main className="wrap control">
        <p role="alert">{account.error}</p>
        <a href="/wardrobe">Retry</a>
        <button onClick={() => signOut({ callbackUrl: "/" })}>Sign out</button>
      </main>
    );
  if (!account.email && !preview)
    return <main className="wrap control">Loading wardrobe…</main>;
  const name = prefs.name;
  const missing = cats
    .slice(0, 5)
    .find((c) => !pieces.some((x) => x.cat === c));
  const nav = pages.map((p, i) => (
    <button
      className={page === i ? "current" : ""}
      key={p}
      onClick={() => go(i)}
    >
      {p}
    </button>
  ));
  return (
    <>
      <header>
        <div className="wrap bar">
          <button className="logo" onClick={() => location.assign("/")}>
            <Hanger />
            Drape
          </button>
          <nav>
            {nav}
            <a className="plain" href="/pricing">
              Pricing
            </a>
          </nav>
          <div className="row">
            <button
              className="plain"
              aria-label="Favorites"
              onClick={() => {
                go(0);
                C("Favorites");
              }}
            >
              <Heart />
            </button>
            <span className="line" />
            <button
              aria-label="Account"
              title={name}
              className="plain"
              onClick={() => {
                B(undefined);
                D(prefs);
                M("Profile");
              }}
            >
              <span className="avatar">
                {name === "My profile"
                  ? "D"
                  : name
                      .split(/[ ._-]+/)
                      .map((x: string) => x[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
              </span>
              <span className="profileName">{name}</span>
              <ChevronDown />
            </button>
            <button
              className="mobile plain"
              aria-label="Navigation"
              onClick={() => G(!menu)}
            >
              <Menu />
            </button>
          </div>
        </div>
        {menu && (
          <div className="menu">
            {nav}
            <a href="/pricing">Pricing</a>
          </div>
        )}
      </header>
      <main className="wrap">
        {preview && (
          <p className="notice">
            Demo · Changes stay in this tab until you close it.{" "}
            <a className="plain" href="/login">
              Sign in
            </a>
          </p>
        )}
        <div className="intro">
          <div>
            <h1>{title}</h1>
            <p>
              {page < 2
                ? pieces.length + " items"
                : page === 2
                  ? looks.length + " outfits"
                  : refs.length + " references"}
              {page < 2 && demo && (
                <>
                  {" "}
                  ·{" "}
                  <button className="link" onClick={() => M("Sample wardrobe")}>
                    Sample wardrobe
                  </button>
                </>
              )}
            </p>
          </div>
          <div className="actions">
            {page < 2 && (
              <label className="search">
                <Search />
                <input
                  placeholder="Search wardrobe"
                  value={query}
                  onChange={(e) => Q(e.target.value)}
                />
                {query && (
                  <button className="plain" onClick={() => Q("")}>
                    <X />
                  </button>
                )}
              </label>
            )}
            {mainButton}
          </div>
        </div>
        {page === 1 && (
          <section>
            <div className="apart">
              <h2>Your look</h2>
              <div className="row">
                <select value={vibe} onChange={(e) => V(e.target.value)}>
                  {["Everyday", "Smart casual", "Weekend"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <button
                  onClick={() => suggest(Math.random)}
                  disabled={!pieces.length}
                >
                  <Shuffle />
                  Suggest
                </button>
              </div>
            </div>
            <div className="board">
              {chosen.length ? (
                chosen.map((x) => (
                  <button key={key(x)} onClick={() => toggle(x)}>
                    <img src={src(x)} alt={x.name} />
                    <X />
                  </button>
                ))
              ) : (
                <p>Select pieces below or try a suggested combination.</p>
              )}
            </div>
            <div className="apart">
              <p>
                {chosen.length
                  ? chosen.length + " selected · Tap a piece to remove it."
                  : "Build a look from your wardrobe."}
              </p>
              <div className="row">
                <button onClick={() => L([])}>Clear</button>
                <button
                  disabled={chosen.length < 2}
                  className="primary"
                  onClick={() => {
                    D({
                      kind: "look",
                      name: vibe + " look",
                      ids: chosen.map(key),
                    });
                    M("Save outfit");
                  }}
                >
                  <Bookmark />
                  Save outfit
                </button>
              </div>
            </div>
          </section>
        )}
        {page < 2 && (
          <>
            {categories}
            {grid}
            {!shown.length && (
              <section className="empty">
                <Shirt />
                <h2>
                  {pieces.length
                    ? "No matching pieces"
                    : "Your wardrobe is empty"}
                </h2>
                {pieces.length ? (
                  <button onClick={reset}>Clear filters</button>
                ) : (
                  mainButton
                )}
              </section>
            )}
          </>
        )}
        {page === 2 &&
          (!looks.length ? (
            <section className="empty">
              <Layers />
              <h2>Build your first outfit</h2>
              <p>
                Combine pieces in Style Studio and save your favorite looks
                here.
              </p>
              {mainButton}
            </section>
          ) : (
            <div className="grid">
              {looks.map((x) => (
                <button className="card" key={x.id} onClick={() => edit(x)}>
                  <div className="collage">
                    {x.ids
                      ?.map(resolve)
                      .filter(Boolean)
                      .slice(0, 4)
                      .map((y) => (
                        <img key={key(y!)} src={src(y!)} alt={y!.name} />
                      ))}
                  </div>
                  <strong>{x.name}</strong>
                  <small>
                    {x.ids?.map(resolve).filter(Boolean).length} pieces
                  </small>
                </button>
              ))}
            </div>
          ))}
        {page === 3 && (
          <>
            <section>
              <h2>Style references</h2>
              <p>
                Upload screenshots of looks you like, or import photos from a
                connected account. Suggestions favor your most recent reference
                color.
              </p>
              <div className="row flow">
                {["Instagram", "Pinterest"].map((n) => (
                  <button
                    key={n}
                    onClick={() =>
                      account[n]
                        ? work("Importing", async () => {
                            J(await post(n));
                            M("Choose a reference");
                          })
                        : M(n)
                    }
                  >
                    {n === "Instagram" ? <Camera /> : <Images />}
                    {account[n] ? "Import from " : ""}
                    {n}
                  </button>
                ))}
                {account.admin && (
                  <button
                    disabled={!refs.length}
                    onClick={() =>
                      !account.ai
                        ? M("AI setup")
                        : work("Reading references", async () => {
                            const d = await post(
                              "style",
                              undefined,
                              undefined,
                              refs.map((x) => x.id!),
                              JSON.stringify(
                                pieces.map((x) => [x.name, x.color]),
                              ),
                            );
                            D({ ...refs[0], ...d.tags });
                            M("Style analysis");
                          })
                    }
                  >
                    <Sparkles />
                    Analyze style
                  </button>
                )}
              </div>
            </section>
            <section>
              <h2>What to wear</h2>
              <p>
                {refs[0]?.color
                  ? "Pick up the " +
                    refs[0].color.toLowerCase() +
                    " from your latest reference in one piece. Keep the rest neutral. "
                  : "Start with one textured piece and balance it with simple, solid colors. "}
                {demo
                  ? "Add your own clothes for shopping suggestions."
                  : missing
                    ? "Consider adding " +
                      missing.toLowerCase() +
                      " in a neutral shade to fill a gap in your closet."
                    : "You have all five staples. Try a different layer before buying another piece."}
              </p>
              <button
                onClick={() => {
                  go(1);
                  suggest(Math.random);
                }}
              >
                Try a look
              </button>
            </section>
            <div className="grid">
              {refs.map((x) => (
                <button key={x.id} className="card" onClick={() => edit(x)}>
                  <div className="photo">
                    <img src={src(x)} alt="" />
                  </div>
                  <strong>{x.name}</strong>
                  <p>{x.note || x.color}</p>
                </button>
              ))}
            </div>
          </>
        )}
      </main>
      {modal && (
        <div
          className="shade"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) M("");
          }}
        >
          <div
            className="dialog"
            role="dialog"
            aria-label={modal}
            aria-modal="true"
          >
            <div className="apart">
              <h2>{modal}</h2>
              <button
                className="plain"
                aria-label="Close"
                disabled={!!busy}
                onClick={() => M("")}
              >
                <X />
              </button>
            </div>
            {modal === "Filters" && (
              <>
                <p>Color</p>
                <div className="row flow">
                  {[
                    "",
                    ...Array.from(
                      new Set(pieces.map((x) => x.color || "").filter(Boolean)),
                    ),
                  ].map((c) => (
                    <button
                      key={c}
                      className={c === color ? "active" : ""}
                      onClick={() => {
                        F(c);
                        M("");
                      }}
                    >
                      {c && <i style={{ background: colors[c] || "#ddd" }} />}
                      {c || "All colors"}
                    </button>
                  ))}
                </div>
              </>
            )}
            {modal === "Sort by" &&
              [
                "Newest first",
                "Oldest first",
                "Name A–Z",
                "Favorites first",
              ].map((x) => (
                <button
                  key={x}
                  className="wide"
                  onClick={() => {
                    S(x);
                    M("");
                  }}
                >
                  {x}
                  {sort === x && <Check />}
                </button>
              ))}
            {modal === "Sample wardrobe" && (
              <>
                <p>
                  These nine example pieces let you try Drape. Your first upload
                  replaces the sample collection. Saved looks keep their sample
                  photos.
                </p>
                <button
                  className="primary"
                  onClick={() =>
                    work("Saving", async () => {
                      await save({ ...prefs, hide: true });
                      L([]);
                      go(0);
                    })
                  }
                >
                  Start with an empty wardrobe
                </button>
              </>
            )}
            {modal === "Profile" && (
              <>
                <p>
                  <LockKeyhole />{" "}
                  {account.admin
                    ? "Administrator · Private"
                    : account.email
                      ? "User · Private"
                      : "Private wardrobe"}
                </p>
                <p>{account.email}</p>
                <div className="row flow">
                  <a href="/pricing">Pricing</a>
                  {account.admin ? (
                    <a href="/admin">AI settings</a>
                  ) : (
                    <span>{account.credits} AI edits left</span>
                  )}
                </div>
                <label>
                  Display name
                  <input
                    maxLength={80}
                    value={draft.name}
                    onChange={(e) => D({ ...draft, name: e.target.value })}
                  />
                </label>
                {!real.length && (
                  <label className="row">
                    <input
                      type="checkbox"
                      checked={!draft.hide}
                      onChange={(e) => D({ ...draft, hide: !e.target.checked })}
                    />
                    Show sample wardrobe
                  </label>
                )}
                <button
                  className="primary wide"
                  disabled={!!busy || !draft.name.trim()}
                  onClick={() =>
                    work("Saving", async () => {
                      await save(draft);
                      M("");
                      tell("Profile saved");
                    })
                  }
                >
                  Save profile
                </button>
                {preview ? (
                  <a href="/login">Sign in with Google</a>
                ) : (
                  <button onClick={() => signOut({ callbackUrl: "/" })}>
                    <LogOut />
                    Sign out
                  </button>
                )}
              </>
            )}
            {["Instagram", "Pinterest"].includes(modal) && (
              <>
                <p>
                  Direct import needs an authorized {modal}{" "}
                  {modal === "Instagram"
                    ? "professional account with media access"
                    : "account with pin read access"}
                  . No account is connected.
                </p>
                <p>
                  Save a screenshot of the look you like and upload it as a
                  private style reference.
                </p>
                <button className="primary" onClick={() => add("ref")}>
                  Upload screenshot
                </button>
              </>
            )}
            {modal === "Choose a reference" && (
              <>
                {!social.length && <p>No photos available.</p>}
                <div className="flow row">
                  {social.map((u) => (
                    <button
                      key={u}
                      onClick={() =>
                        work("Loading", async () => {
                          const r = await fetch(u);
                          if (!r.ok)
                            throw Error("Upload a screenshot instead.");
                          await pick(
                            [new File([await r.blob()], "ref.jpg")],
                            "ref",
                          );
                        })
                      }
                    >
                      <img width="100" src={u} alt="Import" />
                    </button>
                  ))}
                </div>
              </>
            )}
            {modal === "AI setup" && (
              <>
                <p>
                  {account.admin
                    ? "Set the server API key and redeploy to enable garment processing."
                    : "AI needs activation by the administrator. Your free credits are untouched."}
                </p>
                {account.admin ? (
                  <a
                    className="primary"
                    target="_blank"
                    rel="noopener"
                    href="/admin"
                  >
                    AI settings
                  </a>
                ) : (
                  <button
                    className="primary"
                    onClick={() =>
                      work("Sending", async () => {
                        await send("request");
                        tell("Activation requested");
                      })
                    }
                  >
                    Request activation
                  </button>
                )}
                <button
                  className="wide"
                  onClick={() =>
                    work("Checking", async () => {
                      const a = await (await fetch("/api")).json();
                      if (a.email) A(a);
                      M(photo ? "Add photos" : "");
                    })
                  }
                >
                  Return to review
                </button>
              </>
            )}
            {modal === "Add photos" && !photo && (
              <>
                <label
                  className="drop"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    work("Preparing", () =>
                      pick(Array.from(e.dataTransfer.files)),
                    );
                  }}
                >
                  <CloudUpload />
                  <strong>Choose photos or drop them here</strong>
                  <p>JPG, PNG or WebP · Multiple photos supported</p>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const a = Array.from(e.target.files || []);
                      work("Preparing", () => pick(a));
                    }}
                  />
                </label>
                <label className="camera">
                  <Camera />
                  Take a photo
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(e) => {
                      const a = Array.from(e.target.files || []);
                      work("Preparing", () => pick(a));
                    }}
                  />
                </label>
                <p>
                  {draft.kind === "piece"
                    ? "Photograph one item per frame in natural light against a plain background."
                    : "Choose a screenshot or photo of a look you love."}{" "}
                  Photos are compressed before upload.
                </p>
              </>
            )}
            {([
              "Piece details",
              "Inspiration",
              "Outfit",
              "Save outfit",
              "Style analysis",
            ].includes(modal) ||
              (modal === "Add photos" && photo)) && (
              <>
                {draft.kind === "look" ? (
                  <div className="board">
                    {draft.ids
                      ?.map(resolve)
                      .filter(Boolean)
                      .map((x) => (
                        <img key={key(x!)} src={src(x!)} alt={x!.name} />
                      ))}
                  </div>
                ) : (
                  <img
                    className="preview"
                    src={modal === "Add photos" ? url || undefined : src(draft)}
                    alt={draft.name}
                  />
                )}
                {photo &&
                  draft.kind === "piece" &&
                  account.ai &&
                  !account.admin &&
                  !account.credits && (
                    <a className="wide" href="/pricing" target="_blank">
                      No AI credits left · View pricing
                    </a>
                  )}
                {!preview &&
                  photo &&
                  draft.kind === "piece" &&
                  (!account.ai || account.admin || account.credits > 0) && (
                    <>
                      <button
                        disabled={!!busy}
                        className="wide"
                        onClick={() =>
                          !account.ai
                            ? M("AI setup")
                            : work("Steaming and tagging", async () => {
                                const d = await post("edit", undefined, photo);
                                if (!account.admin)
                                  A({
                                    ...account,
                                    credits: Math.max(0, account.credits - 1),
                                  });
                                B(
                                  (
                                    await resize(
                                      await (await fetch(d.image)).blob(),
                                    )
                                  ).file,
                                );
                                D({ ...draft, ...d.tags });
                                tell(
                                  d.tags.name
                                    ? "Review the generated details"
                                    : "Edited photo ready. Add details manually.",
                                );
                              })
                        }
                      >
                        <Sparkles />
                        {account.ai
                          ? account.admin
                            ? "Steam & tag · Admin"
                            : "Steam & tag · " + account.credits + " left"
                          : "Activate AI processing"}
                      </button>
                      {account.ai && (
                        <p>
                          Sends this photo to OpenAI.{" "}
                          {account.admin
                            ? "Provider fees apply."
                            : "Each successful generation uses one credit."}
                        </p>
                      )}
                    </>
                  )}
                {photo && draft.kind === "piece" && (
                  <>
                    <p>
                      Estimated color · {draft.color}. Choose a type to draft
                      the name and description.
                    </p>
                    <div className="chips">
                      {(types[cats.indexOf(draft.cat!)] || []).map((t) => (
                        <button key={t} onClick={() => D(describe(draft, t))}>
                          {t}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <label>
                  Name
                  <input
                    maxLength={150}
                    value={draft.name}
                    placeholder="e.g. Linen shirt"
                    onChange={(e) => D({ ...draft, name: e.target.value })}
                  />
                </label>
                {draft.kind !== "look" && (
                  <div className="row fields">
                    {draft.kind === "piece" && (
                      <label>
                        Category
                        <select
                          value={draft.cat}
                          onChange={(e) => D({ ...draft, cat: e.target.value })}
                        >
                          {cats.map((c) => (
                            <option key={c}>{c}</option>
                          ))}
                        </select>
                      </label>
                    )}
                    <label>
                      Color
                      <input
                        list="colors"
                        maxLength={80}
                        value={draft.color || ""}
                        onChange={(e) => D({ ...draft, color: e.target.value })}
                      />
                      <datalist id="colors">
                        {Object.keys(colors).map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </datalist>
                    </label>
                  </div>
                )}
                <label>
                  {draft.kind === "piece" ? "Description" : "Notes"}
                  <textarea
                    maxLength={1400}
                    rows={3}
                    placeholder="Fabric, fit, season or styling notes"
                    value={draft.note || ""}
                    onChange={(e) => D({ ...draft, note: e.target.value })}
                  />
                </label>
                <div className="row flow">
                  {draft.id && draft.sample == null && (
                    <button
                      aria-label="Delete"
                      onClick={() => M("Delete item?")}
                    >
                      <Trash2 />
                    </button>
                  )}
                  {draft.kind === "piece" && draft.id && (
                    <button
                      onClick={() => {
                        L([draft]);
                        go(1);
                      }}
                    >
                      Style it
                    </button>
                  )}
                  {draft.kind === "look" && draft.id && (
                    <button
                      onClick={() => {
                        L(draft.ids!.map(resolve).filter(Boolean) as Item[]);
                        go(1);
                      }}
                    >
                      Remix
                    </button>
                  )}
                  <button
                    className="primary"
                    disabled={!!busy || !draft.name.trim()}
                    onClick={() =>
                      work("Saving", async () => {
                        const y = await save(
                          draft,
                          modal === "Add photos" ? photo : undefined,
                        );
                        if (photo && queue.length) {
                          if (demo && draft.kind === "piece") L([]);
                          B(undefined);
                          await pick(queue);
                          return;
                        }
                        if (photo && draft.kind === "piece") {
                          if (demo) L([]);
                          go(0);
                        } else if (draft.kind === "look") {
                          L([]);
                          go(2);
                        } else {
                          L((old) =>
                            old.map((x) => (key(x) === key(y) ? y : x)),
                          );
                          M("");
                        }
                        tell("Saved");
                      })
                    }
                  >
                    {queue.length
                      ? "Save & next (" + queue.length + ")"
                      : draft.id
                        ? "Save changes"
                        : draft.kind === "look"
                          ? "Save outfit"
                          : draft.kind === "piece"
                            ? "Save to wardrobe"
                            : "Save reference"}
                  </button>
                </div>
              </>
            )}
            {modal === "Delete item?" && (
              <>
                <p>
                  Delete {draft.name}? This cannot be undone.
                  {draft.kind === "piece"
                    ? " It will also disappear from saved outfits."
                    : ""}
                </p>
                <button
                  className="primary"
                  onClick={() =>
                    work("Removing", async () => {
                      await post("delete", draft);
                      R((old) => old.filter((x) => x.id !== draft.id));
                      L((old) => old.filter((x) => x.id !== draft.id));
                      M("");
                    })
                  }
                >
                  Delete permanently
                </button>
              </>
            )}
          </div>
        </div>
      )}
      {(message || busy) && (
        <div className="toast" role="status">
          {busy ? busy + "…" : message}
        </div>
      )}
    </>
  );
}
