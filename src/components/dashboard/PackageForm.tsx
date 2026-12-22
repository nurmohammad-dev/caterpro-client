"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ImageIcon,
  Loader2,
  Plus,
  Save,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiAuthFetch, apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { TApiResponse, TCategory, TMenuItem, TPackage } from "@/types";

type PackageFormProps = {
  mode: "create" | "edit";
  initialPackage?: TPackage;
  backHref?: string;
};

const MENU_CATEGORY_SUGGESTIONS = [
  "Starter",
  "Main Course",
  "Rice & Bread",
  "Side Dish",
  "Salad",
  "Dessert",
  "Beverage",
];

const createMenuItemId = (): string => {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
};

const createEmptyMenuItem = (): TMenuItem => ({
  id: createMenuItemId(),
  name: "",
  description: "",
  category: "Main Course",
  image: "",
});

const isValidHttpUrl = (value: string): boolean => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

export function PackageForm({
  mode,
  initialPackage,
  backHref = "/dashboard/manager/packages",
}: PackageFormProps) {
  const router = useRouter();
  const isEdit = mode === "edit";

  const [categories, setCategories] = useState<TCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  const [name, setName] = useState(initialPackage?.name ?? "");
  const [businessName, setBusinessName] = useState(
    initialPackage?.businessName ?? ""
  );
  const [categoryId, setCategoryId] = useState(
    initialPackage?.categoryId ? String(initialPackage.categoryId) : ""
  );
  const [description, setDescription] = useState(
    initialPackage?.description ?? ""
  );
  const [pricePerPerson, setPricePerPerson] = useState(
    initialPackage ? String(initialPackage.pricePerPerson) : ""
  );
  const [minGuests, setMinGuests] = useState(
    initialPackage ? String(initialPackage.minGuests) : "50"
  );
  const [image, setImage] = useState(initialPackage?.image ?? "");
  const [coverPreviewFailed, setCoverPreviewFailed] = useState(false);
  const [galleryText, setGalleryText] = useState(
    Array.isArray(initialPackage?.images)
      ? initialPackage.images.join("\n")
      : ""
  );
  const [additionalInfo, setAdditionalInfo] = useState(
    initialPackage?.additionalInfo ?? ""
  );
  const [isAvailable, setIsAvailable] = useState(
    initialPackage ? initialPackage.isAvailable : true
  );
  const [isFeatured, setIsFeatured] = useState(
    initialPackage ? initialPackage.isFeatured : false
  );
  const [menuItems, setMenuItems] = useState<TMenuItem[]>(() => {
    if (
      Array.isArray(initialPackage?.menuItems) &&
      initialPackage.menuItems.length > 0
    ) {
      return initialPackage.menuItems.map((item) => ({
        id: item.id || createMenuItemId(),
        name: item.name || "",
        description: item.description || "",
        category: item.category || "Main Course",
        image: item.image || "",
      }));
    }
    return [createEmptyMenuItem()];
  });

  const [failedMenuImages, setFailedMenuImages] = useState<
    Record<string, boolean>
  >({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load categories for the dropdown
  useEffect(() => {
    let active = true;

    const loadCategories = async () => {
      setCategoriesLoading(true);
      try {
        const res = await apiFetch<TApiResponse<TCategory[]>>("/categories");
        if (!active) return;
        const list = Array.isArray(res.data) ? res.data : [];
        setCategories(list);

        if (!isEdit && list.length > 0) {
          setCategoryId((prev) => prev || list[0]._id);
        }
      } catch {
        if (active) setCategories([]);
      } finally {
        if (active) setCategoriesLoading(false);
      }
    };

    loadCategories();
    return () => {
      active = false;
    };
  }, [isEdit]);

  // Reset cover image error flag when the URL changes
  useEffect(() => {
    setCoverPreviewFailed(false);
  }, [image]);

  const handleMenuItemChange = (
    id: string,
    field: keyof Omit<TMenuItem, "id">,
    value: string
  ) => {
    setMenuItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
    if (field === "image") {
      setFailedMenuImages((prev) => {
        if (!prev[id]) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  const handleAddMenuItem = () => {
    setMenuItems((prev) => [...prev, createEmptyMenuItem()]);
  };

  const handleRemoveMenuItem = (id: string) => {
    setMenuItems((prev) =>
      prev.length <= 1 ? prev : prev.filter((item) => item.id !== id)
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    const trimmedImage = image.trim();
    const trimmedBusinessName = businessName.trim();
    const trimmedAdditionalInfo = additionalInfo.trim();

    if (!trimmedName) {
      setError("Package name is required.");
      return;
    }

    if (!categoryId) {
      setError("Please select a catering category.");
      return;
    }

    if (!trimmedDescription) {
      setError("Package description is required.");
      return;
    }

    const parsedPrice = Number(pricePerPerson);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError("Price per person must be a positive number.");
      return;
    }

    const parsedMinGuests = Number(minGuests);
    if (!Number.isInteger(parsedMinGuests) || parsedMinGuests < 1) {
      setError("Minimum guests must be a whole number of at least 1.");
      return;
    }

    if (trimmedImage && !isValidHttpUrl(trimmedImage)) {
      setError("Cover image URL must start with http:// or https://.");
      return;
    }

    const galleryImages = galleryText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    for (let i = 0; i < galleryImages.length; i++) {
      if (!isValidHttpUrl(galleryImages[i])) {
        setError(
          `Gallery image URL #${i + 1} must start with http:// or https://.`
        );
        return;
      }
    }

    if (menuItems.length === 0) {
      setError("Add at least one menu item inside this package.");
      return;
    }

    const cleanedMenuItems: TMenuItem[] = [];
    for (let i = 0; i < menuItems.length; i++) {
      const item = menuItems[i];
      const itemName = item.name.trim();
      const itemCategory = item.category.trim();
      const itemDescription = item.description.trim();
      const itemImage = item.image.trim();

      if (!itemName || !itemCategory || !itemDescription) {
        setError(
          `Menu item #${i + 1} requires a name, category, and description.`
        );
        return;
      }

      if (itemImage && !isValidHttpUrl(itemImage)) {
        setError(
          `Menu item #${i + 1} image URL must start with http:// or https://.`
        );
        return;
      }

      cleanedMenuItems.push({
        id: item.id,
        name: itemName,
        category: itemCategory,
        description: itemDescription,
        image: itemImage,
      });
    }

    const payload = {
      name: trimmedName,
      description: trimmedDescription,
      categoryId,
      image: trimmedImage,
      images: galleryImages,
      pricePerPerson: parsedPrice,
      minGuests: parsedMinGuests,
      menuItems: cleanedMenuItems,
      additionalInfo: trimmedAdditionalInfo,
      businessName: trimmedBusinessName,
      isAvailable,
      isFeatured,
    };

    setIsSubmitting(true);
    try {
      if (isEdit && initialPackage) {
        await apiAuthFetch<TApiResponse<TPackage>>(
          `/packages/${encodeURIComponent(initialPackage._id)}`,
          {
            method: "PATCH",
            body: JSON.stringify(payload),
          }
        );
      } else {
        await apiAuthFetch<TApiResponse<TPackage>>("/packages", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      router.push(backHref);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Could not ${isEdit ? "update" : "create"} package. Please try again.`
      );
      setIsSubmitting(false);
    }
  };

  const showCoverPreview =
    image.trim() !== "" &&
    isValidHttpUrl(image.trim()) &&
    !coverPreviewFailed;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3">
        <Link
          href={backHref}
          className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Packages
        </Link>

        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {isEdit ? "Edit Catering Package" : "Create New Package"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isEdit
              ? "Update pricing, availability, photos, or menu items for this package."
              : "Set your per-person pricing, event category, photos, and full included menu."}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Basic Details */}
        <Card>
          <CardHeader>
            <CardTitle>Package Information</CardTitle>
            <CardDescription>
              Core details displayed in the packages catalog and booking page.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="pkg-name">Package Name *</Label>
                <Input
                  id="pkg-name"
                  placeholder="e.g. Royal Wedding Feast"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pkg-business">
                  Catering Business Name (Optional)
                </Label>
                <Input
                  id="pkg-business"
                  placeholder="e.g. Dhaka Spice Catering"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="pkg-category">Event Category *</Label>
                <select
                  id="pkg-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  disabled={isSubmitting || categoriesLoading}
                  required
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50"
                >
                  {categoriesLoading ? (
                    <option value="">Loading categories...</option>
                  ) : categories.length === 0 ? (
                    <option value="">No categories available</option>
                  ) : (
                    <>
                      <option value="">Select category</option>
                      {categories.map((cat) => (
                        <option key={cat._id} value={cat._id}>
                          {cat.name}
                        </option>
                      ))}
                    </>
                  )}
                </select>
                {!categoriesLoading && categories.length === 0 && (
                  <p className="text-xs text-amber-600">
                    Ask an admin to create at least one category first.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pkg-price">Price per Person (BDT) *</Label>
                <Input
                  id="pkg-price"
                  type="number"
                  min={1}
                  step="any"
                  placeholder="e.g. 950"
                  value={pricePerPerson}
                  onChange={(e) => setPricePerPerson(e.target.value)}
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pkg-min-guests">Minimum Guests *</Label>
                <Input
                  id="pkg-min-guests"
                  type="number"
                  min={1}
                  step={1}
                  placeholder="e.g. 50"
                  value={minGuests}
                  onChange={(e) => setMinGuests(e.target.value)}
                  disabled={isSubmitting}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pkg-description">Package Description *</Label>
              <textarea
                id="pkg-description"
                rows={4}
                placeholder="Describe what makes this catering package ideal, serving style, staff support, etc."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isSubmitting}
                required
                className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pkg-additional">
                Additional Information (Optional)
              </Label>
              <textarea
                id="pkg-additional"
                rows={2}
                placeholder="e.g. Includes crockery, buffet setup, and serving crew for 4 hours."
                value={additionalInfo}
                onChange={(e) => setAdditionalInfo(e.target.value)}
                disabled={isSubmitting}
                className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50"
              />
            </div>

            <div className="flex flex-wrap gap-6 border-t pt-4">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  disabled={isSubmitting}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                <span>
                  <strong className="font-medium">Available for booking</strong>
                  <span className="block text-xs text-muted-foreground">
                    Visible to customers on the public packages page
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  disabled={isSubmitting}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                <span>
                  <strong className="font-medium">Featured package</strong>
                  <span className="block text-xs text-muted-foreground">
                    Highlight this menu in the homepage Featured section
                  </span>
                </span>
              </label>
            </div>
          </CardContent>
        </Card>

        {/* Media & Gallery */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-primary" />
              Photos
            </CardTitle>
            <CardDescription>
              Provide direct HTTPS image URLs for the cover thumbnail and
              optional gallery slides.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="pkg-cover">Cover Image URL (Optional)</Label>
                <Input
                  id="pkg-cover"
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <div className="flex h-24 items-center justify-center overflow-hidden rounded-lg border bg-muted">
                {showCoverPreview ? (
                  <img
                    src={image.trim()}
                    alt="Cover preview"
                    onError={() => setCoverPreviewFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1 text-xs text-muted-foreground">
                    <UtensilsCrossed className="h-5 w-5 opacity-50" />
                    <span>Preview</span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pkg-gallery">
                Extra Gallery Image URLs (Optional — one per line)
              </Label>
              <textarea
                id="pkg-gallery"
                rows={3}
                placeholder={"https://example.com/setup-1.jpg\nhttps://example.com/setup-2.jpg"}
                value={galleryText}
                onChange={(e) => setGalleryText(e.target.value)}
                disabled={isSubmitting}
                className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 font-mono text-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50"
              />
            </div>
          </CardContent>
        </Card>

        {/* Dynamic Menu Item Builder */}
        <Card>
          <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <CardTitle>Included Menu Items *</CardTitle>
              <CardDescription>
                Add every dish included in the per-person price (minimum 1
                item).
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddMenuItem}
              disabled={isSubmitting}
              className="w-fit gap-1.5"
            >
              <Plus className="h-4 w-4" />
              Add Menu Item
            </Button>
          </CardHeader>

          <CardContent className="space-y-4">
            <datalist id="menu-category-suggestions">
              {MENU_CATEGORY_SUGGESTIONS.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>

            {menuItems.map((item, idx) => {
              const showThumb =
                item.image.trim() !== "" &&
                isValidHttpUrl(item.image.trim()) &&
                !failedMenuImages[item.id];

              return (
                <div
                  key={item.id}
                  className="space-y-3 rounded-xl border bg-muted/20 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Item #{idx + 1}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isSubmitting || menuItems.length <= 1}
                      onClick={() => handleRemoveMenuItem(item.id)}
                      className="h-8 gap-1 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </Button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor={`item-name-${item.id}`}>Dish Name *</Label>
                      <Input
                        id={`item-name-${item.id}`}
                        placeholder="e.g. Kacchi Biryani"
                        value={item.name}
                        onChange={(e) =>
                          handleMenuItemChange(item.id, "name", e.target.value)
                        }
                        disabled={isSubmitting}
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor={`item-cat-${item.id}`}>Category *</Label>
                      <Input
                        id={`item-cat-${item.id}`}
                        list="menu-category-suggestions"
                        placeholder="e.g. Main Course"
                        value={item.category}
                        onChange={(e) =>
                          handleMenuItemChange(
                            item.id,
                            "category",
                            e.target.value
                          )
                        }
                        disabled={isSubmitting}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor={`item-desc-${item.id}`}>
                      Short Description *
                    </Label>
                    <Input
                      id={`item-desc-${item.id}`}
                      placeholder="e.g. Aromatic basmati rice slow-cooked with spiced mutton"
                      value={item.description}
                      onChange={(e) =>
                        handleMenuItemChange(
                          item.id,
                          "description",
                          e.target.value
                        )
                      }
                      disabled={isSubmitting}
                      required
                    />
                  </div>

                  <div className="flex items-end gap-3">
                    <div className="flex-1 space-y-1">
                      <Label htmlFor={`item-img-${item.id}`}>
                        Dish Image URL (Optional)
                      </Label>
                      <Input
                        id={`item-img-${item.id}`}
                        type="url"
                        placeholder="https://example.com/dish.jpg"
                        value={item.image}
                        onChange={(e) =>
                          handleMenuItemChange(item.id, "image", e.target.value)
                        }
                        disabled={isSubmitting}
                      />
                    </div>

                    <div className="flex h-9 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-background">
                      {showThumb ? (
                        <img
                          src={item.image.trim()}
                          alt={item.name || `Item ${idx + 1}`}
                          onError={() =>
                            setFailedMenuImages((prev) => ({
                              ...prev,
                              [item.id]: true,
                            }))
                          }
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <UtensilsCrossed className="h-3.5 w-3.5 text-muted-foreground/40" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            <Button
              type="button"
              variant="outline"
              onClick={handleAddMenuItem}
              disabled={isSubmitting}
              className="w-full gap-1.5 border-dashed"
            >
              <Plus className="h-4 w-4" />
              Add Another Menu Item
            </Button>
          </CardContent>
        </Card>

        {/* Form Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Link
            href={backHref}
            className={cn(
              buttonVariants({ variant: "outline" }),
              isSubmitting && "pointer-events-none opacity-50"
            )}
          >
            Cancel
          </Link>
          <Button type="submit" disabled={isSubmitting} className="gap-2">
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {isEdit ? "Saving Changes..." : "Creating Package..."}
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                {isEdit ? "Save Changes" : "Create Package"}
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}