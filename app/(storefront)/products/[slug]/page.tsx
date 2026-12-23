import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProductDetail } from "@/components/product/product-detail";
import { getProductBySlug, getProductReviews, getRelatedProducts, getFilteredProducts } from "@/features/catalog/data";

// F2: ISR — regenerate every 2 minutes in the background.
// Admin mutations clear Redis immediately; Next.js Data Cache clears on this TTL.
export const revalidate = 120;

// Pre-render the 20 most recent products at build/deploy time
export async function generateStaticParams() {
  try {
    const { products } = await getFilteredProducts({}, { page: 1, perPage: 20 });
    return products.map((p) => ({ slug: p.slug }));
  } catch {
    return [];
  }
}

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "https://elarisstore.com");
const BRAND_NAME = process.env.NEXT_PUBLIC_BRAND_NAME ?? "Elaris";

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};

  const minPrice = Math.min(...product.variants.map((v) => v.price));
  const formattedPrice = (minPrice / 100).toFixed(2);
  const title = `${product.name} — ${BRAND_NAME}`;
  const description = product.description.slice(0, 155);
  const image = product.images[0]?.src;
  const url = `${APP_URL}/products/${slug}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "article",
      ...(image
        ? {
            images: [
              {
                url: image,
                alt: product.images[0].alt,
                width: 1200,
                height: 630
              }
            ]
          }
        : {})
    },
    other: {
      "product:price:amount": formattedPrice,
      "product:price:currency": "BDT"
    }
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const [reviewSummary, relatedProducts] = await Promise.all([
    getProductReviews(product.id),
    getRelatedProducts(product.categorySlug, product.id, 4)
  ]);

  const minPrice = Math.min(...product.variants.map((v) => v.price));
  const inStock = product.variants.some((v) => v.stock > 0);
  const url = `${APP_URL}/products/${slug}`;
  const image = product.images[0]?.src;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    url,
    ...(image ? { image } : {}),
    brand: { "@type": "Brand", name: BRAND_NAME },
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "BDT",
      price: (minPrice / 100).toFixed(2),
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: BRAND_NAME }
    },
    ...(reviewSummary.totalCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: reviewSummary.averageRating,
            reviewCount: reviewSummary.totalCount
          }
        }
      : {})
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c")
        }}
      />
      <ProductDetail product={product} reviewSummary={reviewSummary} relatedProducts={relatedProducts} />

    </>
  );
}

