"use client";

import { useState, useEffect } from "react";
import { useCarrito } from "../components/CarritoContext";
import { URL_SHEET, parseHoja, type Producto, type Categoria } from "@/lib/catalogo";

// Para sumar o sacar categorias de esta pagina, cambia estas palabras.
// Se comparan con la clave y el nombre de cada categoria de la planilla.
const MOSTRAR = ["recuerdo", "souvenir", "sticker"];

export default function Recuerdos() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [activa, setActiva] = useState("");
  const [sub, setSub] = useState("");
  const [estado, setEstado] = useState<"cargando" | "listo" | "error">("cargando");
  const { items, agregar, actualizar, setAbierto, total, cantidad } = useCarrito();

  useEffect(() => {
    fetch(URL_SHEET)
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.text();
      })
      .then((text) => {
        const hoja = parseHoja(text);
        const repetidos = new Set(hoja.productos.map((p) => p.id).filter((id, i, ids) => ids.indexOf(id) !== i));
        // El carrito distingue por id: si la planilla lo repite, se le suma el nombre
        const activos = hoja.productos
          .filter((p) => p.activo)
          .map((p) => (repetidos.has(p.id) ? { ...p, id: p.id + "-" + p.nombre } : p));
        const elegidas = hoja.categorias.filter(
          (c) =>
            MOSTRAR.some((m) => (c.slug + " " + c.nombre).toLowerCase().includes(m)) &&
            activos.some((p) => p.categoria === c.slug)
        );
        setProductos(activos);
        setCategorias(elegidas);
        setActiva(elegidas[0]?.slug || "");
        setEstado("listo");
      })
      .catch(() => setEstado("error"));
  }, []);

  const deCategoria = productos.filter((p) => p.categoria === activa);
  const subs = (categorias.find((c) => c.slug === activa)?.subs || []).filter((s) =>
    deCategoria.some((p) => p.subcategoria === s)
  );
  const visibles = deCategoria.filter((p) => !sub || p.subcategoria === sub);

  const sumar = (p: Producto) => {
    agregar({ id: p.id, nombre: p.nombre, precio: p.precio, imagen: p.imagen });
    setAbierto(false); // que el carrito no tape el catalogo en cada toque
  };

  return (
    <main className="min-h-screen bg-[#FAF8F5] pb-28">
      <div className="max-w-3xl mx-auto px-4 pt-6">
        <p className="text-sm font-medium text-[#1A1A1A] tracking-[3px] uppercase">Tienda Cuis</p>
        <p className="text-sm text-[#6b6b6b] mt-1">Elegí las cantidades y mandanos el pedido por WhatsApp.</p>
      </div>

      <div className="sticky top-0 z-10 bg-[#FAF8F5]">
        <div className="max-w-3xl mx-auto px-4 py-3">
          <div className="flex gap-2">
            {categorias.map((c) => (
              <button
                key={c.slug}
                onClick={() => { setActiva(c.slug); setSub(""); window.scrollTo({ top: 0 }); }}
                className={"flex-1 py-3 px-2 rounded text-sm font-medium border " +
                  (activa === c.slug ? "bg-[#2D2B45] text-white border-[#2D2B45]" : "bg-white text-[#2D2B45] border-[#E8E4DB]")}
              >
                {c.nombre}
              </button>
            ))}
          </div>
          {subs.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pt-2">
              {["", ...subs].map((s) => (
                <button
                  key={s || "todas"}
                  onClick={() => setSub(s)}
                  className={"text-xs px-3 py-2 rounded-full border whitespace-nowrap " +
                    (sub === s ? "bg-[#9BA88D] text-white border-[#9BA88D]" : "bg-white text-[#6b6b6b] border-[#E8E4DB]")}
                >
                  {s || "Todas"}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4">
        {estado === "cargando" && <p className="text-sm text-[#6b6b6b] py-10 text-center">Cargando productos…</p>}
        {estado === "error" && <p className="text-sm text-[#6b6b6b] py-10 text-center">No se pudo cargar el catálogo. Recargá la página.</p>}
        {estado === "listo" && categorias.length === 0 && (
          <p className="text-sm text-[#6b6b6b] py-10 text-center">No hay productos disponibles. <a href="/catalogo" className="underline">Ver todo el catálogo</a></p>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {visibles.map((p) => {
            const q = items.find((i) => i.id === p.id)?.cantidad || 0;
            return (
              <div key={p.id} className="bg-white border border-[#E8E4DB] rounded overflow-hidden flex flex-col">
                <div className="aspect-square flex items-center justify-center p-2">
                  {p.imagen ? (
                    <img src={p.imagen} alt={p.nombre} loading="lazy" className="w-full h-full object-contain" />
                  ) : (
                    <span className="text-xs text-[#9BA88D] tracking-widest">TC</span>
                  )}
                </div>
                <div className="p-3 flex flex-col flex-1">
                  <h2 className="text-sm font-medium text-[#1A1A1A] leading-snug">{p.nombre}</h2>
                  <p className="text-base font-medium text-[#2D2B45] mt-1 mb-2">${p.precio.toLocaleString("es-AR")}</p>
                  <div className="mt-auto">
                    {p.sinStock ? (
                      <p className="text-sm text-center text-[#6b6b6b] py-2">Sin stock</p>
                    ) : q === 0 ? (
                      <button onClick={() => sumar(p)} className="w-full bg-[#E8673A] text-white text-sm font-medium py-2.5 rounded-sm">Agregar</button>
                    ) : (
                      <div className="flex items-center justify-between gap-1">
                        <button onClick={() => actualizar(p.id, q - 1)} aria-label="Quitar uno" className="w-10 h-10 border border-[#E8E4DB] rounded-sm text-[#2D2B45] text-lg">−</button>
                        <input
                          type="number" inputMode="numeric" min="1" value={q} aria-label="Cantidad"
                          onChange={(e) => { const v = parseInt(e.target.value, 10); if (v > 0) actualizar(p.id, v); }}
                          className="w-full min-w-0 h-10 text-center text-base text-[#1A1A1A] border border-[#E8E4DB] rounded-sm"
                        />
                        <button onClick={() => actualizar(p.id, q + 1)} aria-label="Agregar uno" className="w-10 h-10 border border-[#E8E4DB] rounded-sm text-[#2D2B45] text-lg">+</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {cantidad > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#E8E4DB] p-3">
          <button onClick={() => setAbierto(true)} className="block w-full max-w-3xl mx-auto bg-[#25d366] text-white font-medium py-3.5 rounded-sm">
            Ver mi pedido · ${total.toLocaleString("es-AR")}
          </button>
        </div>
      )}
    </main>
  );
}
