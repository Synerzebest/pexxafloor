"use client";

import { packInclVatCents } from "@/lib/pricing/pack";
import { useParams, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Navbar, Footer, ProBadge } from "@/components";
import { useCart, PackItem } from "@/context/CartContext";
import { useEffect, useMemo, useState } from "react";
import { useQuotes, type PackQuoteDetails, type PackQuoteDraft } from "@/context/QuoteContext";

import { usePackConfig } from "@/hooks/usePackConfig";
import { usePackProducts } from "@/hooks/usePackProducts";
import { usePackTotal } from "@/hooks/usePackTotal";
import { useUserProfile } from "@/hooks/useUserProfile";

import { PackGallery } from "@/components/pack/PackGallery";
import { PackConfigForm } from "@/components/pack/PackConfigForm";
import { PackProductsCollapse } from "@/components/pack/PackProductsCollapse";
import { PackIncluded } from "@/components/pack/PackIncluded";
import { PackOptions } from "@/components/pack/PackOptions";
import { PackTotalBox } from "@/components/pack/PackTotalBox";
import { PackMobileFooter } from "@/components/pack/PackMobileFooter";
import { PackCalepinageOption } from "@/components/pack/PackCalepinageOption";
import { PackShareQuoteModal } from "@/components/pack/PackShareQuoteModal";
import { PackSaveQuoteModal } from "@/components/pack/PackSaveQuoteModal";

function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded-md bg-gray-200 ${className || ""}`} />
  );
}

function PackPageSkeleton() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 md:py-12 relative top-24 space-y-4 pb-36">
      <SkeletonBlock className="h-10 w-52 md:w-64" />

      <div className="grid gap-10 lg:grid-cols-3">
        <div className="space-y-4">
          <SkeletonBlock className="aspect-square w-full rounded-xl" />
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <SkeletonBlock key={index} className="aspect-square rounded-lg" />
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-8">
          <div className="rounded-xl border border-gray-100 bg-white p-6 space-y-5">
            <SkeletonBlock className="h-7 w-44" />
            <div className="grid gap-4 md:grid-cols-2">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="space-y-2">
                  <SkeletonBlock className="h-4 w-24" />
                  <SkeletonBlock className="h-10 w-full rounded-lg" />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-6 space-y-4">
            <SkeletonBlock className="h-7 w-56" />
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50 px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <SkeletonBlock className="h-8 w-8 rounded-md" />
                  <div className="space-y-2">
                    <SkeletonBlock className="h-4 w-48 max-w-[55vw]" />
                    <SkeletonBlock className="h-3 w-24" />
                  </div>
                </div>
                <SkeletonBlock className="h-5 w-20" />
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-6 space-y-4">
            <SkeletonBlock className="h-7 w-40" />
            {Array.from({ length: 2 }).map((_, index) => (
              <SkeletonBlock key={index} className="h-12 w-full rounded-lg" />
            ))}
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-6 space-y-4">
            <SkeletonBlock className="h-7 w-32" />
            <SkeletonBlock className="h-12 w-full rounded-lg" />
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-6">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-2">
                <SkeletonBlock className="h-4 w-24" />
                <SkeletonBlock className="h-8 w-36" />
              </div>
              <SkeletonBlock className="h-11 w-40 rounded-lg" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function PackConfigurator({ introduction }: { introduction: React.ReactNode }) {
  const { slug } = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const packId = searchParams.get("packId");
  const quoteId = searchParams.get("quoteId");

  const { items, addToCart } = useCart();
  const { getQuote, saveQuote, setCurrentDraft } = useQuotes();
  const { isPro } = useUserProfile();
  const savedQuote = quoteId ? getQuote(quoteId) : undefined;
  const tSave = useTranslations("QuoteSave");

  const existingPack = items.find(
    (i): i is PackItem => i.type === "pack" && i.id === packId
  );
  const [activeQuoteId, setActiveQuoteId] = useState<string | undefined>(
    savedQuote?.id
  );
  const [activeProjectReference, setActiveProjectReference] = useState<
    string | undefined
  >(savedQuote?.projectReference);
  const [activeCustomerName, setActiveCustomerName] = useState<string | undefined>(
    savedQuote?.customerName
  );
  const [activeCustomerPhone, setActiveCustomerPhone] = useState<string | undefined>(
    savedQuote?.customerPhone
  );
  const [activeCustomerEmail, setActiveCustomerEmail] = useState<string | undefined>(
    savedQuote?.customerEmail
  );
  const [activeProjectType, setActiveProjectType] = useState<string | undefined>(
    savedQuote?.projectType
  );
  const [activeAdditionalItems, setActiveAdditionalItems] = useState(
    savedQuote?.additionalItems || []
  );
  // The configured pack is already a saved quote (opened from the list, or saved here)
  const hasQuote = Boolean(activeQuoteId || savedQuote?.id || quoteId);
  const linkedQuote = getQuote(activeQuoteId || savedQuote?.id || "");
  const [isSavingQuote, setIsSavingQuote] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [calepinage, setCalepinage] = useState<boolean>(
    savedQuote?.calepinage ?? existingPack?.calepinage ?? false
  );

  // Configuration 
  const {
    surface,
    pasDePose,
    tuyauType,
    typeAgrafe,
    typeIsolation,
    setSurface,
    setPasDePose,
    setTuyauType,
    setTypeAgrafe,
    setTypeIsolation
  } = usePackConfig(existingPack, searchParams.get("surface"));

  // Produits, options et quantités
  const {
    packId: dbPackId,
    products,
    included,
    options,
    quantities,
    setQuantities,
    initialQuantities,
    selectedOptions,
    setSelectedOptions,
    isInitialLoading,
    isRecalculating,
    error,
  } = usePackProducts({
    slug,
    surface,
    pasDePose,
    tuyauType,
    typeAgrafe,
    typeIsolation,
    existingPack,
    savedQuote,
  });

  // Total
  const total = usePackTotal({
    products,
    quantities,
    options,
    selectedOptions,
  });
  // TVAC = exact sum of the TVAC lines shown (never "HTVA total × 1.21", which rounds differently)
  const totalInclVatCents = packInclVatCents(
    [...products, ...options.filter((option) => selectedOptions[option.id])],
    quantities
  );

  const galleryProducts = [
    ...products,
    ...included,
    ...options.filter((option) => selectedOptions[option.id]),
  ];

  useEffect(() => {
    if (quoteId) return;
    setActiveQuoteId(undefined);
    setActiveProjectReference(undefined);
    setActiveCustomerName(undefined);
    setActiveCustomerPhone(undefined);
    setActiveCustomerEmail(undefined);
    setActiveProjectType(undefined);
    setActiveAdditionalItems([]);
  }, [quoteId, slug]);

  const currentDraft: PackQuoteDraft = useMemo(
    () => ({
      quoteId: activeQuoteId || savedQuote?.id,
      projectReference: activeProjectReference || savedQuote?.projectReference,
      customerName: activeCustomerName || savedQuote?.customerName,
      customerPhone: activeCustomerPhone || savedQuote?.customerPhone,
      customerEmail: activeCustomerEmail || savedQuote?.customerEmail,
      projectType: activeProjectType || savedQuote?.projectType,
      additionalItems: activeAdditionalItems.length
        ? activeAdditionalItems
        : savedQuote?.additionalItems,
      pack_id: dbPackId || savedQuote?.pack_id || existingPack?.pack_id,
      slug,
      surface,
      pasDePose,
      tuyauType,
      typeIsolation,
      typeAgrafe,
      calepinage,
      quantities,
      selectedOptions,
      products: [
        ...products,
        ...included,
        ...options.filter((o) => selectedOptions[o.id]),
      ].map((p) => ({
        id: p.id,
        pack_item_id: p.pack_item_id,
        product_id: p.product_id,
        description: p.description,
        unit_price: p.price,
        image: p.image,
        reference: p.reference,
        total_price: p.price * (quantities[p.id] ?? 1),
      })),
      total,
    }),
    [
      activeQuoteId,
      activeProjectReference,
      activeCustomerName,
      activeCustomerPhone,
      activeCustomerEmail,
      activeProjectType,
      activeAdditionalItems,
      savedQuote?.id,
      savedQuote?.projectReference,
      savedQuote?.customerName,
      savedQuote?.customerPhone,
      savedQuote?.customerEmail,
      savedQuote?.projectType,
      savedQuote?.additionalItems,
      savedQuote?.pack_id,
      dbPackId,
      existingPack?.pack_id,
      slug,
      surface,
      pasDePose,
      tuyauType,
      typeIsolation,
      typeAgrafe,
      calepinage,
      quantities,
      selectedOptions,
      products,
      included,
      options,
      total,
    ]
  );

  useEffect(() => {
    setCurrentDraft(currentDraft);
    return () => setCurrentDraft(null);
  }, [currentDraft, setCurrentDraft]);

  useEffect(() => {
    if (!savedQuote) return;

    setActiveQuoteId(savedQuote.id);
    setActiveProjectReference(savedQuote.projectReference);
    setActiveCustomerName(savedQuote.customerName);
    setActiveCustomerPhone(savedQuote.customerPhone);
    setActiveCustomerEmail(savedQuote.customerEmail);
    setActiveProjectType(savedQuote.projectType);
    setActiveAdditionalItems(savedQuote.additionalItems || []);
    setSurface(savedQuote.surface);
    setPasDePose(savedQuote.pasDePose);
    setTuyauType(savedQuote.tuyauType);
    setTypeAgrafe(savedQuote.typeAgrafe);
    setTypeIsolation(savedQuote.typeIsolation);
    setCalepinage(savedQuote.calepinage);
  }, [savedQuote?.id]);

  const handleAddToCart = () => {
    addToCart({
      type: "pack",
      id: existingPack?.id || `pack-${Date.now()}`,
      pack_id: dbPackId || existingPack?.pack_id,
      slug,
      surface,
      pasDePose,
      tuyauType,
      typeIsolation,
      typeAgrafe,
      calepinage,
      quantities,
      selectedOptions,
      products: [
        ...products,
        ...included,
        ...options.filter((o) => selectedOptions[o.id]),
      ].map((p) => ({
        id: p.id,
        pack_item_id: p.pack_item_id,
        product_id: p.product_id,
        description: p.description,
        unit_price: p.price,
        image: p.image,
        reference: p.reference,
        total_price: p.price * (quantities[p.id] ?? 1),
      })),
      total,
      quantity: existingPack?.quantity || 1,
    });
  };

  const handleSaveQuote = async () => {
    if (!isPro) {
      window.alert("L’enregistrement des devis est réservé aux comptes PRO.");
      return;
    }

    setIsSaveModalOpen(true);
  };

  const handleSaveQuoteDetails = async (details: PackQuoteDetails) => {
    try {
      setIsSavingQuote(true);
      // Once saved, the configured pack stays linked to its quote: later saves update it
      const saved = await saveQuote(currentDraft, details, {
        updateExisting: hasQuote,
      });

      setActiveQuoteId(saved.id);
      setActiveProjectReference(saved.projectReference);
      setActiveCustomerName(saved.customerName);
      setActiveCustomerPhone(saved.customerPhone);
      setActiveCustomerEmail(saved.customerEmail);
      setActiveProjectType(saved.projectType);
      setActiveAdditionalItems(saved.additionalItems || []);

      // Keep the link in the URL so a reload or "back" still shows "Voir le devis"
      if (quoteId !== saved.id) {
        const url = new URL(window.location.href);
        url.searchParams.set("quoteId", saved.id);
        window.history.replaceState(null, "", url);
      }

      // The modal stays open so the PRO can share the quote right away
      toast.success(tSave("savedToast"));
    } catch (error) {
      console.error(error);
      window.alert("Impossible d’enregistrer le devis.");
    } finally {
      setIsSavingQuote(false);
    }
  };

  const handleShareQuote = () => {
    setIsShareModalOpen(true);
  };

  const handleShareSavedQuote = () => {
    setIsSaveModalOpen(false);
    setIsShareModalOpen(true);
  };

  if (error && products.length === 0) {
    return (
      <div className="p-10 text-center text-red-600">
        {introduction}
        {error}
      </div>
    );
  }

  if (isInitialLoading) {
    return (
      <>
        <Navbar />
        <ProBadge />
        <div className="mx-auto max-w-7xl px-4 pt-32">{introduction}</div>
        <PackPageSkeleton />
        <Footer />
      </>
    );
  }


  return (
    <>
      <Navbar />
      <ProBadge />

      {/* Wrapper bounds the sticky mobile total bar so it stops above the footer */}
      <div>
      <section className="mx-auto max-w-7xl px-4 py-8 md:py-12 mt-24 space-y-4">
        {introduction}

        {existingPack && (
          <div className="text-sm text-orange-700 bg-orange-100 p-3 rounded-lg border border-orange-200">
            Vous modifiez un pack déjà présent dans votre panier.
          </div>
        )}

        {error && (
          <div
            className="text-sm p-3 rounded-lg border text-red-700 bg-red-50 border-red-200"
          >
            {error}
          </div>
        )}

        <div className="grid gap-10 lg:grid-cols-3">
          {/* COLONNE GAUCHE */}
          <PackGallery products={galleryProducts} />

          {/* COLONNE DROITE */}
          <div className="lg:col-span-2 space-y-8">
            <PackConfigForm
              slug={slug}
              surface={surface}
              pasDePose={pasDePose}
              tuyauType={tuyauType}
              typeAgrafe={typeAgrafe}
              typeIsolation={typeIsolation}
              projectReference={activeProjectReference || savedQuote?.projectReference}
              onSurfaceChange={setSurface}
              onPasDePoseChange={setPasDePose}
              onTuyauTypeChange={setTuyauType}
              onTypeAgrafeChange={setTypeAgrafe}
              onTypeIsolationChange={setTypeIsolation}
            />

            <PackProductsCollapse
              products={products}
              quantities={quantities}
              initialQuantities={initialQuantities}
              setQuantities={setQuantities}
            />

            <PackIncluded included={included} />

            <PackOptions
              options={options}
              selectedOptions={selectedOptions}
              setSelectedOptions={setSelectedOptions}
              quantities={quantities}
              setQuantities={setQuantities}
            />

            <PackCalepinageOption
              calepinage={calepinage}
              setCalepinage={setCalepinage}
            />

            <PackTotalBox
              total={total}
              totalInclVatCents={totalInclVatCents}
              onAddToCart={handleAddToCart}
              onOpenQuote={handleSaveQuote}
              onShareQuote={handleShareQuote}
              isEditing={!!existingPack}
              disabled={isRecalculating || isSavingQuote}
              isPro={isPro === true}
              hasQuote={hasQuote}
            />
          </div>
        </div>
      </section>

      <PackMobileFooter
        total={total}
        totalInclVatCents={totalInclVatCents}
        onAddToCart={handleAddToCart}
        onOpenQuote={handleSaveQuote}
        onShareQuote={handleShareQuote}
        isEditing={!!existingPack}
        disabled={isRecalculating || isSavingQuote}
        isPro={isPro === true}
        hasQuote={hasQuote}
      />
      </div>

      <PackShareQuoteModal
        open={isShareModalOpen}
        draft={currentDraft}
        isPro={isPro === true}
        quoteDate={linkedQuote?.savedAt}
        onClose={() => setIsShareModalOpen(false)}
      />

      <PackSaveQuoteModal
        open={isSaveModalOpen}
        saving={isSavingQuote}
        initialDetails={{
          projectReference: activeProjectReference || savedQuote?.projectReference,
          customerName: activeCustomerName || savedQuote?.customerName,
          customerPhone: activeCustomerPhone || savedQuote?.customerPhone,
          customerEmail: activeCustomerEmail || savedQuote?.customerEmail,
          projectType: activeProjectType || savedQuote?.projectType,
          additionalItems: activeAdditionalItems.length
            ? activeAdditionalItems
            : savedQuote?.additionalItems,
        }}
        onClose={() => setIsSaveModalOpen(false)}
        onSave={handleSaveQuoteDetails}
        canShare={hasQuote}
        onShare={handleShareSavedQuote}
      />

      <Footer />
    </>
  );
}
