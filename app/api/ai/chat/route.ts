import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { detectShoppingIntent } from "@/lib/ai/intent";
import { matchProducts } from "@/lib/ai/recommendation";
import { formatMoney } from "@/lib/utils/money";
import { storeConfig, storePolicies } from "@/config/store";
import { rateLimiter } from "@/lib/rate-limit/rate-limit";
import { getClientIp } from "@/lib/auth/otp";
import { getServerSession } from "@/lib/auth/server";
import { prisma } from "@/db/prisma";
import { getDynamicStoreContext } from "@/lib/ai/store-context";

const bodySchema = z.object({
  message: z.string().min(1).max(500)
});

// Comprehensive store knowledge base
const storeKnowledge: Record<string, string> = {
  greeting: "Hello! I am ELARIS AI, your personal shopping assistant. I can help you discover outfits, place orders, track existing shipments in real time, check active promo codes, or answer questions about delivery, returns, and sizing. How can I assist you today?",
  how_to_order: `How to place an order on ELARIS:
1. Browse /shop or use the search bar to find your favorite apparel.
2. Select your size (XS–XXL) & color on the product page.
3. Click "Add to Cart" or "Buy Now".
4. Open your Shopping Bag and click "Proceed to Checkout".
5. Enter your delivery address (inside Dhaka or any district across Bangladesh).
6. Select payment method: Cash on Delivery (COD), bKash, Nagad, or Debit/Credit Card.
7. Click "Place Order". You'll instantly receive an SMS/email confirmation with your order number!`,
  shipping: `We deliver nationwide across Bangladesh:\n• Dhaka City: ৳${storePolicies.shipping.insideDhakaFee} delivery fee (${storePolicies.shipping.dhakaDays})\n• Outside Dhaka (all 64 districts): ৳${storePolicies.shipping.outsideDhakaFee} delivery fee (${storePolicies.shipping.outsideDhakaDays})\n• Free Delivery: Automatically applied on orders of ৳${storePolicies.shipping.freeThreshold.toLocaleString()} or more, or with code ${storePolicies.shipping.freeShippingCode}.`,
  return: `You may return or exchange any unworn, unwashed item with tags attached within ${storePolicies.returns.days} days of delivery. Free size exchanges are available. You can initiate a return or exchange directly from Account → Orders.`,
  refund: `Refunds are processed within ${storePolicies.returns.refundDays} after our inspection team receives and verifies the returned item. Refunds are returned to your original payment method or bKash/Nagad.`,
  cancel_order: `You can cancel or modify an order before it has been dispatched from Account → Orders. If your order is already packed or in transit, please contact our support team immediately at ${storeConfig.contact.phone} or ${storeConfig.contact.email}.`,
  size: "We provide size guides (XS, S, M, L, XL, XXL) on every product page. All measurements are in inches. Regular cuts fit true to size; for a relaxed oversized streetwear aesthetic, we recommend sizing up one size.",
  payment: "We accept Cash on Delivery (COD) across all Bangladesh, bKash, Nagad, Rocket, and all major Debit/Credit cards (Visa, Mastercard, Amex via SSLCommerz).",
  fabric_care: "All ELARIS garments are crafted from premium cotton, linen, and knit blends. Wash cold inside out with similar colors, avoid bleach, tumble dry on low heat, and iron inside out on medium heat.",
  contact: `You can reach the ELARIS team via:\n• Email: ${storeConfig.contact.email}\n• Phone: ${storeConfig.contact.phone}\n• Store Location: ${storeConfig.contact.address}\n• Operating Hours: Sunday – Thursday, 9:00 AM – 6:00 PM (BST).`,
  order_help: "To track your order, please provide your Order Number (e.g., #ATC-XXXXX). You can also track your order at /track or view your history under Account → Orders."
};

function findKnowledge(message: string): string | null {
  const normalized = message.toLowerCase();
  if (normalized.match(/^(hi|hello|hey|greetings|who are you|what can you do)\b/)) return storeKnowledge.greeting;
  if (normalized.match(/how.*(?:order|buy|purchase)|order.*(?:process|guide|steps|procedure)|kivabe.*order|order.*kivabe|place.*order|order.*niom/)) return storeKnowledge.how_to_order;
  if (normalized.match(/cancel.*order|change.*order|modify.*order/)) return storeKnowledge.cancel_order;
  if (normalized.match(/ship|deliver|delivery|courier|free ship/)) return storeKnowledge.shipping;
  if (normalized.match(/return|exchange|send back/)) return storeKnowledge.return;
  if (normalized.match(/refund|money back/)) return storeKnowledge.refund;
  if (normalized.match(/size|sizing|guide|fit|measure/)) return storeKnowledge.size;
  if (normalized.match(/care|wash|fabric|iron|shrink/)) return storeKnowledge.fabric_care;
  if (normalized.match(/pay|payment|bkash|nagad|cod|card/)) return storeKnowledge.payment;
  if (normalized.match(/contact|support|help|email|reach|phone|address|location|store|hours/)) return storeKnowledge.contact;
  if (normalized.match(/track.*order|where.*order|my order.*status|order.*status/)) return storeKnowledge.order_help;
  return null;
}

async function findOrderDetails(
  message: string,
  session: { userId?: string } | null
): Promise<string | null> {
  const match = message.match(/\b((?:ATC|ORD|ATELIER)[A-Z0-9_-]+)\b/i) || message.match(/#([a-zA-Z0-9-]{6,})/);
  if (!match) return null;
  const orderNum = (match[1] || match[0]).replace(/^#/, "").trim();

  // HIGH-09 FIX: Require authenticated session to look up and inspect customer orders
  if (!session?.userId) {
    return `To protect your privacy and view details for order #${orderNum}, please sign in to your ELARIS account, or visit our tracking page at /track with your verified order token.`;
  }

  try {
    const order = await prisma.order.findFirst({
      where: {
        userId: session.userId,
        OR: [
          { orderNumber: { equals: orderNum, mode: "insensitive" } },
          { id: orderNum }
        ]
      },
      include: {
        items: { select: { name: true, quantity: true, color: true, size: true } },
        shipments: { select: { carrier: true, trackingNumber: true, status: true, estimatedDelivery: true }, take: 1, orderBy: { createdAt: "desc" } }
      }
    });

    if (!order) {
      return `I couldn't find an order matching #${orderNum} under your account. Please check your order history under Account → Orders or verify the order number.`;
    }

    const itemsSummary = order.items.map((i) => `${i.quantity}x ${i.name} (${i.color}/${i.size})`).join(", ");
    const shipment = order.shipments[0];
    const shipmentText = shipment
      ? ` Courier: ${shipment.carrier || "Courier Service"} (Tracking: ${shipment.trackingNumber || "Assigned"}). Status: ${shipment.status.replace(/_/g, " ")}.`
      : "";

    return `Order #${order.orderNumber} is currently ${order.status.replace(/_/g, " ")}. Total: ${formatMoney(order.grandTotal)} (${order.paymentStatus}). Items: ${itemsSummary}.${shipmentText} You can view full tracking details at /track/${order.orderNumber}.`;
  } catch {
    return null;
  }
}

async function findCouponDetails(session: { userId?: string } | null): Promise<string> {
  // HIGH-08 FIX: For guests, return standard public store offers without exposing database coupons
  if (!session?.userId) {
    return `Current offers at ELARIS:\n• Free nationwide delivery on orders over ${formatMoney(storePolicies.shipping.freeThreshold * 100)} (use code '${storePolicies.shipping.freeShippingCode}' or applied automatically at checkout).\n• Sign in to your account to view member-exclusive discount codes, or explore our latest arrivals on the shop page!`;
  }

  try {
    const now = new Date();
    const coupons = await prisma.coupon.findMany({
      where: {
        status: "ACTIVE",
        deletedAt: null,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] }
        ]
      },
      take: 6,
      orderBy: { createdAt: "desc" }
    });

    const publicCoupons = coupons.filter((c) => {
      const codeUpper = c.code.toUpperCase();
      const titleUpper = c.title.toUpperCase();
      const isInternal =
        codeUpper.includes("STAFF") ||
        codeUpper.includes("INTERNAL") ||
        codeUpper.includes("SECRET") ||
        codeUpper.includes("TEST") ||
        codeUpper.includes("ADMIN") ||
        titleUpper.includes("INTERNAL") ||
        titleUpper.includes("STAFF");
      const isExhausted = c.usageLimit !== null && c.usageCount >= c.usageLimit;
      return !isInternal && !isExhausted;
    });

    if (publicCoupons.length > 0) {
      // MED-02: Format PERCENTAGE, FIXED_AMOUNT, and FREE_SHIPPING coupons consistently with formatMoney
      const list = publicCoupons.slice(0, 4).map((c) => {
        let val: string;
        if (c.type === "PERCENTAGE") {
          val = `${c.value}% OFF`;
          if (c.maxDiscount) {
            val += ` (up to ${formatMoney(c.maxDiscount)})`;
          }
        } else if (c.type === "FIXED_AMOUNT") {
          val = `${formatMoney(c.value)} OFF`;
        } else if (c.type === "FREE_SHIPPING") {
          val = "Free Shipping";
        } else {
          val = `${formatMoney(c.value)} OFF`;
        }

        const min = c.minSubtotal ? ` (Min spend: ${formatMoney(c.minSubtotal)})` : "";
        return `• Code '${c.code}': ${val}${min}`;
      }).join("\n");
      return `Current active offers & coupons for members:\n${list}\n• Code '${storePolicies.shipping.freeShippingCode}': Free nationwide delivery on orders over ${formatMoney(storePolicies.shipping.freeThreshold * 100)}.\nApply code at checkout!`;
    }
  } catch {}
  return `Current offers:\n• Use code '${storePolicies.shipping.freeShippingCode}' for free delivery on orders over ${formatMoney(storePolicies.shipping.freeThreshold * 100)}.\n• Explore current deals and new arrivals on our collection pages!`;
}

async function callLLM(
  message: string,
  context: string,
  matchedProducts?: Array<{ name: string; price: string; link: string }>
): Promise<string | null> {
  const apiKey = process.env.AI_PROVIDER_API_KEY;
  if (!apiKey) return null;

  const isGemini =
    process.env.AI_PROVIDER?.toLowerCase() === "gemini" ||
    apiKey.startsWith("AIza") ||
    apiKey.startsWith("AQ.");

  const preferredModel =
    process.env.AI_MODEL_CHAT ||
    (isGemini ? "gemini-3.5-flash" : "gpt-4o-mini");

  const modelsToTry = isGemini
    ? Array.from(new Set([preferredModel, "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-2.5-flash-lite", "gemini-3.8-flash", "gemini-flash-latest"]))
    : [preferredModel, "gpt-4o-mini", "gpt-3.5-turbo"];

  const productContext =
    matchedProducts && matchedProducts.length > 0
      ? `\n\nMATCHED PRODUCTS IN STORE:\n${matchedProducts.map((p) => `- ${p.name} (${p.price}) -> [View Product](${p.link})`).join("\n")}`
      : "";

  const systemPrompt = `You are ELARIS AI, the sophisticated, polite, and highly intelligent personal shopping assistant for ELARIS (elaris-store.vercel.app), a premier fashion and apparel brand in Bangladesh.

STORE KNOWLEDGE & CATALOG CONTEXT:
${context}${productContext}

INTELLIGENCE & BEHAVIOR:
- Website Identity: You are directly built into the ELARIS website (elaris-store.vercel.app). Never claim you do not know the website or lack data.
- Ordering Guide: If asked how to order, clearly guide them: 1. Browse /shop, 2. Select size & color, 3. Click "Add to Cart" or "Buy Now", 4. Proceed to Checkout, 5. Enter shipping address, 6. Choose Cash on Delivery (COD), bKash, Nagad, or Cards, 7. Click Place Order.
- Deep Reasoning: If a customer asks a question, styling tip, fabric inquiry, or website navigation not explicitly in the context, use your advanced fashion, styling, and e-commerce intelligence to synthesize an accurate, elegant, and helpful answer.
- Customer Language: Always reply in the same language as the customer (English, বাংলা / Bengali, or Banglish).
- Product Advice: When matched products exist, give polite, stylish outfit and sizing advice and invite them to explore the items.
- Fresh/Restocking Catalog: When no products match or the catalog is restocking, politely explain that new season pieces are dropping regularly, highlight relevant categories (e.g. Menswear, Casual Shirts, Panjabi, Hoodies), and invite them to browse the shop or reach out to our styling team.
- Accuracy: All currency is in BDT (৳). Only mention real policies, delivery fees (৳60 Dhaka, ৳120 outside Dhaka, free over ৳2,000), 14-day returns, and COD/bKash payments.
- Tone: Welcoming, concise (2-4 sentences or clear bullet points), fashionable, and helpful.`;

  for (const model of modelsToTry) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6500);

      if (isGemini) {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: {
              parts: [{ text: systemPrompt }]
            },
            contents: [
              { role: "user", parts: [{ text: message }] }
            ],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 600
            }
          }),
          signal: controller.signal
        });
        clearTimeout(timeout);
        if (res.ok) {
          const data = await res.json();
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) return text.trim();
        }
      } else {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: message }
            ],
            max_tokens: 600,
            temperature: 0.7
          }),
          signal: controller.signal
        });
        clearTimeout(timeout);
        if (res.ok) {
          const data = await res.json();
          const text = data.choices?.[0]?.message?.content;
          if (text) return text.trim();
        }
      }
    } catch {
      // Try next fallback model
      continue;
    }
  }
  return null;
}

type ProductMatches = Awaited<ReturnType<typeof matchProducts>>;

function buildProductCards(
  matches: ProductMatches
): Array<{ id: string; name: string; slug: string; price: string; image: string; available: boolean }> {
  return matches.map(({ product }) => {
    const cheapestVariant =
      product.variants.length > 0
        ? product.variants.reduce((a, b) => (a.price < b.price ? a : b))
        : null;
    const inStock = product.variants.some((v) => v.stock > 0);
    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: cheapestVariant ? formatMoney(cheapestVariant.price) : "৳0",
      image: product.images[0]?.src ?? "",
      available: inStock
    };
  });
}

export async function POST(request: NextRequest) {
  // 20 AI requests per minute per IP
  const ip = getClientIp(request as any);
  const rl = await rateLimiter.consume(`ai-chat:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Message is required and must be under 500 characters." }, { status: 422 });
  }

  const { message } = parsed.data;
  const normalized = message.toLowerCase();
  const session = await getServerSession();

  // 1. Check for real-time order tracking with order number
  const orderDetails = await findOrderDetails(message, session);
  if (orderDetails) {
    return NextResponse.json({
      intent: "ORDER_STATUS",
      text: orderDetails,
      products: []
    });
  }

  // 2. Check for discount / coupon queries
  if (normalized.match(/coupon|discount|promo|voucher|deal|save\d+/)) {
    const couponInfo = await findCouponDetails(session);
    return NextResponse.json({
      intent: "GENERAL_SUPPORT",
      text: couponInfo,
      products: []
    });
  }

  // 3. Check store knowledge base
  const directKnowledge = findKnowledge(message);
  const structured = detectShoppingIntent(message);

  if (directKnowledge) {
    return NextResponse.json({
      intent: structured.intent,
      text: directKnowledge,
      products: []
    });
  }

  // 4. Non-product questions (orders without number, support, general queries)
  if (structured.intent !== "PRODUCT_SEARCH") {
    const dynamicContext = await getDynamicStoreContext();
    const llmAnswer = await callLLM(message, dynamicContext);
    const fallbackText =
      structured.intent === "ORDER_STATUS"
        ? storeKnowledge.order_help
        : structured.intent === "RETURN"
          ? storeKnowledge.return
          : structured.intent === "DELIVERY"
            ? storeKnowledge.shipping
            : "I'm here to help! You can ask me to discover outfits, track an order (e.g. #ATC-XXXXX), check active coupons, or ask about our shipping, returns, and sizing.";

    return NextResponse.json({
      intent: structured.intent,
      text: llmAnswer ?? fallbackText,
      products: []
    });
  }

  // 5. Product search & recommendations
  const matches = await matchProducts(structured.filters ?? {}, 4);
  const finalMatches = matches.length > 0
    ? matches
    : await matchProducts({ query: message }, 3);

  const products = buildProductCards(finalMatches);
  const dynamicContext = await getDynamicStoreContext();

  let text = "";
  if (finalMatches.length === 0) {
    const llmFallback = await callLLM(message, dynamicContext);
    text =
      llmFallback ??
      "I couldn't find any products matching that description right now. We are actively updating our new season collections — explore our categories on the shop page or let me know what color and style you prefer!";
  } else {
    const matchedItems = products.map((p) => ({
      name: p.name,
      price: p.price,
      link: `/products/${p.slug}`
    }));
    const llmAnswer = await callLLM(message, dynamicContext, matchedItems);
    text =
      llmAnswer ??
      (finalMatches.length === 1
        ? "I found a product that matches what you're looking for:"
        : `Here are ${finalMatches.length} products that match your description:`);
  }

  return NextResponse.json({
    intent: "PRODUCT_SEARCH",
    text,
    products,
    filters: structured.filters
  });
}
