// Lectura de la planilla de productos (Google Sheet publicado como CSV).
//
// Columnas de productos (sin fila de encabezado):
//   A id | B nombre | C precio | D categoria (clave) | E descripcion | F imagen
//   G activo | H destacado (ya no se usa) | I sinStock | J (reservada: texto de portada del PDF)
//   K subcategoria
//   L "tambien en": categorias extra separadas por "|" ("clave" o "clave>Subcategoria")
// Tabla de categorias (la edita el panel, columnas M:O, una categoria por fila):
//   M clave | N nombre visible | O subcategorias separadas por "|"

export const URL_SHEET =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vSwYgDLYIoWa51tr5CppwEtnF864vXU5su5UpQmae7rcbOc8OLH-26i8WsXXR4LvpbfK9HJYlYDAlfO/pub?gid=1201411934&single=true&output=csv";

export type Producto = {
  id: string;
  nombre: string;
  precio: number;
  categoria: string;
  subcategoria: string;
  tambien: string[];
  descripcion: string;
  imagen: string;
  activo: boolean;
  destacado: boolean;
  sinStock: boolean;
};

export type Categoria = {
  slug: string;
  nombre: string;
  subs: string[];
};

// Si la planilla todavia no tiene la tabla de categorias, se arman estas
// a partir de los productos (mismo orden y nombres que tenia el sitio).
const CATEGORIAS_BASE: { slug: string; nombre: string }[] = [
  { slug: "mates", nombre: "Mates" },
  { slug: "bombillas", nombre: "Bombillas" },
  { slug: "vasos", nombre: "Vasos" },
  { slug: "complementos", nombre: "Materos" },
  { slug: "souvenirs", nombre: "Souvenirs" },
  { slug: "planchas de stickers", nombre: "Planchas de stickers" },
  { slug: "combos", nombre: "Combos" },
];

// Parser CSV con comillas: soporta comas, saltos de linea y comillas dobles
// dentro de una celda (como exporta Google Sheets).
export function parseCSV(text: string): string[][] {
  const filas: string[][] = [];
  let fila: string[] = [];
  let celda = "";
  let entreComillas = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (entreComillas) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          celda += '"';
          i++;
        } else {
          entreComillas = false;
        }
      } else {
        celda += c;
      }
    } else if (c === '"') {
      entreComillas = true;
    } else if (c === ",") {
      fila.push(celda);
      celda = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      fila.push(celda);
      filas.push(fila);
      fila = [];
      celda = "";
    } else {
      celda += c;
    }
  }
  if (celda !== "" || fila.length > 0) {
    fila.push(celda);
    filas.push(fila);
  }
  return filas;
}

export function parseHoja(text: string): { productos: Producto[]; categorias: Categoria[] } {
  const filas = parseCSV(text);

  const productos: Producto[] = [];
  const categorias: Categoria[] = [];

  for (const cols of filas) {
    const nombre = (cols[1] || "").trim();
    if (nombre) {
      productos.push({
        id: (cols[0] || "").trim(),
        nombre,
        precio: Number(cols[2]),
        categoria: (cols[3] || "").trim(),
        descripcion: cols[4] || "",
        imagen: (cols[5] || "").trim(),
        activo: cols[6]?.trim().toUpperCase() === "TRUE",
        destacado: cols[7]?.trim().toUpperCase() === "TRUE",
        sinStock: cols[8]?.trim().toUpperCase() === "TRUE",
        subcategoria: (cols[10] || "").trim(),
        tambien: (cols[11] || "")
          .split("|")
          .map((x) => x.trim())
          .filter(Boolean),
      });
    }

    const slug = (cols[12] || "").trim();
    if (slug) {
      categorias.push({
        slug,
        nombre: (cols[13] || "").trim() || slug,
        subs: (cols[14] || "")
          .split("|")
          .map((s) => s.trim())
          .filter(Boolean),
      });
    }
  }

  return { productos, categorias: categorias.length > 0 ? categorias : categoriasPorDefecto(productos) };
}

function categoriasPorDefecto(productos: Producto[]): Categoria[] {
  const usadas = new Set(productos.map((p) => p.categoria).filter(Boolean));
  const lista: Categoria[] = CATEGORIAS_BASE.filter((c) => usadas.has(c.slug)).map((c) => ({ ...c, subs: [] }));
  const conocidas = new Set(CATEGORIAS_BASE.map((c) => c.slug));
  usadas.forEach((slug) => {
    if (!conocidas.has(slug)) lista.push({ slug, nombre: slug, subs: [] });
  });
  return lista;
}

// Un producto pertenece a su categoria principal y a las extra ("tambien en").
// Con `sub` se filtra ademas por subcategoria.
export function perteneceA(p: Producto, slug: string, sub?: string): boolean {
  if (p.categoria === slug && (!sub || p.subcategoria === sub)) return true;
  return p.tambien.some((entrada) => {
    const [cat, ...resto] = entrada.split(">");
    const subExtra = resto.join(">").trim();
    return cat.trim() === slug && (!sub || subExtra === sub);
  });
}

export function slugify(nombre: string) {
  if (!nombre) return "";
  return nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function whatsappAvisoStock(nombre: string) {
  return "https://wa.me/541123251963?text=" + encodeURIComponent("Hola! Quiero que me avisen cuando tengan stock de " + nombre);
}
