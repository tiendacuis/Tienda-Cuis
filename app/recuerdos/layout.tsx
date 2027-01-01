import type { Metadata } from "next";

// Titulo y texto que muestra WhatsApp al compartir el link
export const metadata: Metadata = {
  title: "Recuerdos y planchas de stickers | Tienda Cuis",
  description: "Catálogo mayorista: elegí las cantidades y mandanos tu pedido por WhatsApp.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
