"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FolderKanban,
  ImageIcon,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, apiAuthFetch, apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";
import type {
  TApiListResponse,
  TApiResponse,
  TCategory,
  TPackage,
} from "@/types";

type TCategoryItem = TCategory & {
  slug?: string;
  description?: string;
  image?: string;
  createdAt?: string;
  updatedAt?: string;
};

const isValidHttpUrl = (value: string): boolean => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

export function AdminCategoriesClient() {
  const [categories, setCategories] = useState<TCategoryItem[]>([]);
  const [packageCounts, setPackageCounts] = useState<Record<string, number>>(
    {}
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Form state (used for both create and edit)
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<TCategoryItem | null>(
    null
  );
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [previewFailed, setPreviewFailed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setConfirmDeleteId(null);

    const [categoriesRes, packagesRes] = await Promise.allSettled([
      apiFetch<TApiResponse<TCategoryItem[]>>("/categories"),
      apiAuthFetch<TApiListResponse<TPackage>>(
        "/packages?includeUnavailable=true&limit=50"
      ),
    ]);

    if (categoriesRes.status === "fulfilled") {
      setCategories(
        Array.isArray(categoriesRes.value.data) ? categoriesRes.value.data : []
      );
    } else {
      setError(
        categoriesRes.reason instanceof Error
          ? categoriesRes.reason.message
          : "Failed to load categories."
      );
    }

    if (packagesRes.status === "fulfilled") {
      const list = Array.isArray(packagesRes.value.data)
        ? packagesRes.value.data
        : [];
      const counts: Record<string, number> = {};
      for (const pkg of list) {
        const id = String(pkg.categoryId || "");
        if (id) {
          counts[id] = (counts[id] || 0) + 1;
        }
      }
      setPackageCounts(counts);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    setPreviewFailed(false);
  }, [image]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        (cat.description || "").toLowerCase().includes(q)
    );
  }, [categories, searchQuery]);

  const openCreateForm = () => {
    setEditingCategory(null);
    setName("");
    setDescription("");
    setImage("");
    setPreviewFailed(false);
    setError(null);
    setIsFormOpen(true);
  };

  const openEditForm = (category: TCategoryItem) => {
    setEditingCategory(category);
    setName(category.name || "");
    setDescription(category.description || "");
    setImage(category.image || "");
    setPreviewFailed(false);
    setError(null);
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingCategory(null);
    setName("");
    setDescription("");
    setImage("");
    setPreviewFailed(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    const trimmedImage = image.trim();

    if (trimmedName.length < 2) {
      setError("Category name must be at least 2 characters long.");
      return;
    }

    if (trimmedImage && !isValidHttpUrl(trimmedImage)) {
      setError("Image URL must start with http:// or https://.");
      return;
    }

    // Build payload cleanly to avoid failing strict optional URL validators
    const payload: Record<string, string> = { name: trimmedName };
    if (trimmedDescription) {
      payload.description = trimmedDescription;
    } else if (editingCategory?.description) {
      payload.description = "";
    }

    if (trimmedImage) {
      payload.image = trimmedImage;
    } else if (editingCategory?.image) {
      payload.image = "";
    }

    setIsSubmitting(true);
    try {
      if (editingCategory) {
        const res = await apiAuthFetch<TApiResponse<TCategoryItem>>(
          `/categories/${encodeURIComponent(editingCategory._id)}`,
          {
            method: "PATCH",
            body: JSON.stringify(payload),
          }
        );

        setCategories((prev) =>
          prev.map((item) =>
            item._id === editingCategory._id ? res.data : item
          )
        );
        setNotice(`Category "${res.data.name}" updated successfully.`);
      } else {
        const res = await apiAuthFetch<TApiResponse<TCategoryItem>>(
          "/categories",
          {
            method: "POST",
            body: JSON.stringify(payload),
          }
        );

        setCategories((prev) => [...prev, res.data]);
        setNotice(`Category "${res.data.name}" created successfully.`);
      }

      closeForm();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Could not ${editingCategory ? "update" : "create"} category.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (category: TCategoryItem) => {
    setDeletingId(category._id);
    setError(null);
    setNotice(null);

    try {
      await apiAuthFetch(`/categories/${encodeURIComponent(category._id)}`, {
        method: "DELETE",
      });

      setCategories((prev) => prev.filter((item) => item._id !== category._id));
      if (editingCategory?._id === category._id) {
        closeForm();
      }
      setConfirmDeleteId(null);
      setNotice(`Category "${category.name}" deleted.`);
    } catch (err) {
      setConfirmDeleteId(null);
      if (err instanceof ApiError && err.status === 409) {
        setError(
          err.message ||
            "This category is linked to existing packages and cannot be deleted."
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Could not delete this category."
        );
      }
    } finally {
      setDeletingId(null);
    }
  };

  const showPreview =
    image.trim() !== "" && isValidHttpUrl(image.trim()) && !previewFailed;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Manage Categories
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create, edit, and organize event catering categories across the
            platform.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            Refresh
          </Button>
          {!isFormOpen && (
            <Button
              type="button"
              size="sm"
              onClick={openCreateForm}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" />
              New Category
            </Button>
          )}
        </div>
      </div>

      {/* Feedback Alerts */}
      {notice && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Create / Edit Category Form */}
      {isFormOpen && (
        <Card className="border-primary/30 shadow-sm">
          <CardHeader className="relative pr-12">
            <button
              type="button"
              onClick={closeForm}
              disabled={isSubmitting}
              aria-label="Close form"
              className="absolute right-4 top-4 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
            >
              <X className="h-4 w-4" />
            </button>
            <CardTitle>
              {editingCategory ? "Edit Category" : "Create New Category"}
            </CardTitle>
            <CardDescription>
              {editingCategory
                ? `Updating "${editingCategory.name}"`
                : "Add an event category such as Wedding, Corporate, or BBQ Night."}
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="cat-name">Category Name *</Label>
                  <Input
                    id="cat-name"
                    placeholder="e.g. Corporate Events"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={isSubmitting}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat-image">Image URL (Optional)</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="cat-image"
                      type="url"
                      placeholder="https://example.com/category.jpg"
                      value={image}
                      onChange={(e) => setImage(e.target.value)}
                      disabled={isSubmitting}
                    />
                    <div className="flex h-9 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
                      {showPreview ? (
                        <img
                          src={image.trim()}
                          alt="Category preview"
                          onError={() => setPreviewFailed(true)}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="h-4 w-4 text-muted-foreground/50" />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cat-description">Description (Optional)</Label>
                <textarea
                  id="cat-description"
                  rows={2}
                  placeholder="Short note describing events under this category..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={isSubmitting}
                  className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeForm}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : editingCategory ? (
                    "Save Changes"
                  ) : (
                    "Create Category"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Search Bar & Count */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search categories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <p className="text-xs text-muted-foreground sm:text-sm">
          Showing{" "}
          <strong className="text-foreground">
            {filteredCategories.length}
          </strong>{" "}
          of <strong className="text-foreground">{categories.length}</strong>{" "}
          categories
        </p>
      </div>

      {/* Category Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-xl border bg-muted/40"
            />
          ))}
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-14 text-center">
          <FolderKanban className="mb-3 h-10 w-10 text-muted-foreground/50" />
          <p className="text-sm font-semibold">
            {categories.length === 0
              ? "No categories created yet"
              : "No categories match your search"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {categories.length === 0
              ? "Click New Category to add your first catering category."
              : "Try clearing the search query."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCategories.map((category) => {
            const count = packageCounts[category._id] ?? 0;
            const hasImage = Boolean(
              category.image && !failedImages[category._id]
            );
            const isDeleting = deletingId === category._id;
            const isConfirming = confirmDeleteId === category._id;

            return (
              <Card key={category._id} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col justify-between gap-4 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
                      {hasImage ? (
                        <img
                          src={category.image}
                          alt={category.name}
                          onError={() =>
                            setFailedImages((prev) => ({
                              ...prev,
                              [category._id]: true,
                            }))
                          }
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <UtensilsCrossed className="h-6 w-6 text-muted-foreground/50" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-base font-semibold">
                          {category.name}
                        </h2>
                        <Badge variant="secondary" className="text-[11px]">
                          {count} {count === 1 ? "pkg" : "pkgs"}
                        </Badge>
                      </div>
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        {category.description || "No description provided."}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t pt-3">
                    {isConfirming ? (
                      <>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={isDeleting}
                          onClick={() => handleDelete(category)}
                        >
                          {isDeleting ? (
                            <>
                              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                              Deleting...
                            </>
                          ) : (
                            "Confirm Delete"
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isDeleting}
                          onClick={() => openEditForm(category)}
                          className="gap-1.5"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(category._id)}
                          className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}