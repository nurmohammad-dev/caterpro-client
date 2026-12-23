"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  Camera,
  CheckCircle2,
  Loader2,
  MapPin,
  Phone,
  Save,
  Upload,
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
import { apiAuthFetch } from "@/lib/api";
import { authClient, useSession } from "@/lib/auth-client";
import { getInitials, getRoleLabel, getUserRole } from "@/lib/format";
import type { TApiResponse, TUserRole } from "@/types";

type TProfileData = {
  _id: string;
  id: string;
  name: string;
  email: string;
  role: TUserRole;
  image?: string;
  emailVerified?: boolean;
  isActive?: boolean;
  contactNumber?: string;
  address?: string;
  businessName?: string;
  description?: string;
  businessImage?: string;
  createdAt?: string;
  updatedAt?: string;
};

const MAX_IMAGE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB
const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

const isValidImageUrl = (value: string): boolean => {
  if (!value) return true;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const isGifUrl = (value: string): boolean => /\.gif(\?|$)/i.test(value);

const uploadImageToImgBB = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  });

  const data = (await response.json().catch(() => ({}))) as {
    url?: string;
    message?: string;
  };

  if (!response.ok || !data.url) {
    throw new Error(data.message || "Image upload failed. Please try again.");
  }

  return data.url;
};

export function ProfileClient() {
  const router = useRouter();
  const { data: session, refetch } = useSession();
  const user = session?.user;
  const sessionRole = getUserRole(user);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const businessInputRef = useRef<HTMLInputElement | null>(null);

  const [profile, setProfile] = useState<TProfileData | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [address, setAddress] = useState("");

  // Manager-only business profile fields
  const [businessName, setBusinessName] = useState("");
  const [description, setDescription] = useState("");
  const [businessImage, setBusinessImage] = useState("");

  const [avatarErrorUrl, setAvatarErrorUrl] = useState<string | null>(null);
  const [businessErrorUrl, setBusinessErrorUrl] = useState<string | null>(null);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingBusinessImage, setUploadingBusinessImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const effectiveRole: TUserRole = profile?.role ?? sessionRole;
  const isManager = effectiveRole === "manager";
  const isBusy =
    loadingProfile || saving || uploadingAvatar || uploadingBusinessImage;

  useEffect(() => {
    if (!user?.id) return;

    let active = true;
    setName(user.name || "");
    setImage(user.image || "");
    setLoadingProfile(true);
    setError(null);

    const loadProfile = async () => {
      try {
        const res = await apiAuthFetch<TApiResponse<TProfileData>>("/users/me");
        if (!active || !res.data) return;

        const data = res.data;
        setProfile(data);
        setName(data.name || user.name || "");
        setImage(data.image || "");
        setContactNumber(data.contactNumber || "");
        setAddress(data.address || "");
        setBusinessName(data.businessName || "");
        setDescription(data.description || "");
        setBusinessImage(data.businessImage || "");
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Could not load full profile details."
        );
      } finally {
        if (active) setLoadingProfile(false);
      }
    };

    void loadProfile();
    return () => {
      active = false;
    };
  }, [user?.id, user?.name, user?.image]);

  const handleFileUpload = async (
    event: ChangeEvent<HTMLInputElement>,
    target: "avatar" | "business"
  ) => {
    const file = event.target.files?.[0];
    // Reset so selecting the same file again still triggers onChange
    event.target.value = "";
    if (!file) return;

    setError(null);
    setSuccess(null);

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Please select a JPG, PNG, WebP, or GIF image.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setError("Image size must be 4 MB or less.");
      return;
    }

    const setUploading =
      target === "avatar" ? setUploadingAvatar : setUploadingBusinessImage;

    setUploading(true);
    try {
      const uploadedUrl = await uploadImageToImgBB(file);
      if (target === "avatar") {
        setAvatarErrorUrl(null);
        setImage(uploadedUrl);
      } else {
        setBusinessErrorUrl(null);
        setBusinessImage(uploadedUrl);
      }
      setSuccess(
        target === "avatar"
          ? "Profile photo uploaded! Click Save Changes to apply it."
          : "Business image uploaded! Click Save Changes to apply it."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to upload image. Please try again."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || uploadingAvatar || uploadingBusinessImage) return;

    setError(null);
    setSuccess(null);

    const trimmedName = name.trim();
    const trimmedImage = image.trim();
    const trimmedContact = contactNumber.trim();
    const trimmedAddress = address.trim();
    const trimmedBusinessName = businessName.trim();
    const trimmedDescription = description.trim();
    const trimmedBusinessImage = businessImage.trim();

    if (trimmedName.length < 2) {
      setError("Name must be at least 2 characters long.");
      return;
    }

    if (!isValidImageUrl(trimmedImage)) {
      setError(
        "Profile image URL must start with http://, https://, or a relative path (/...)."
      );
      return;
    }

    if (trimmedContact.length > 30) {
      setError("Contact number cannot exceed 30 characters.");
      return;
    }

    if (trimmedAddress.length > 300) {
      setError("Address cannot exceed 300 characters.");
      return;
    }

    if (isManager) {
      if (trimmedBusinessName.length > 120) {
        setError("Business name cannot exceed 120 characters.");
        return;
      }
      if (trimmedDescription.length > 1000) {
        setError("Business description cannot exceed 1000 characters.");
        return;
      }
      if (!isValidImageUrl(trimmedBusinessImage)) {
        setError(
          "Business image URL must start with http://, https://, or a relative path (/...)."
        );
        return;
      }
    }

    const payload: Record<string, string> = {
      name: trimmedName,
      image: trimmedImage,
      contactNumber: trimmedContact,
      address: trimmedAddress,
    };

    if (isManager) {
      payload.businessName = trimmedBusinessName;
      payload.description = trimmedDescription;
      payload.businessImage = trimmedBusinessImage;
    }

    setSaving(true);
    try {
      const res = await apiAuthFetch<TApiResponse<TProfileData>>("/users/me", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });

      const updated = res.data;
      if (updated) {
        setProfile(updated);
        setName(updated.name || "");
        setImage(updated.image || "");
        setContactNumber(updated.contactNumber || "");
        setAddress(updated.address || "");
        setBusinessName(updated.businessName || "");
        setDescription(updated.description || "");
        setBusinessImage(updated.businessImage || "");
      }

      // Sync Better Auth session/cache if name or avatar changed
      const nameOrImageChanged =
        trimmedName !== (user.name || "") ||
        trimmedImage !== (user.image || "");

      if (nameOrImageChanged) {
        const { error: syncError } = await authClient.updateUser({
          name: trimmedName,
          image: trimmedImage || null,
        });
        if (syncError) {
          console.warn("Session cache sync warning:", syncError.message);
        }
      }

      await refetch();
      router.refresh();
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update profile right now. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  const trimmedImagePreview = image.trim();
  const showAvatarPreview =
    Boolean(trimmedImagePreview) &&
    isValidImageUrl(trimmedImagePreview) &&
    avatarErrorUrl !== trimmedImagePreview;

  const trimmedBusinessPreview = businessImage.trim();
  const showBusinessPreview =
    Boolean(trimmedBusinessPreview) &&
    isValidImageUrl(trimmedBusinessPreview) &&
    businessErrorUrl !== trimmedBusinessPreview;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          My Profile
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isManager
            ? "Update your personal details, contact information, and catering business profile."
            : "Update your display name, profile photo, and contact details."}
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-4">
          <div className="relative shrink-0">
            <div className="relative h-16 w-16 overflow-hidden rounded-full border bg-muted">
              {showAvatarPreview ? (
                <Image
                  src={trimmedImagePreview}
                  alt={name || user.name || "User"}
                  fill
                  sizes="64px"
                  className="object-cover"
                  unoptimized={isGifUrl(trimmedImagePreview)}
                  onError={() => setAvatarErrorUrl(trimmedImagePreview)}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-lg font-medium text-muted-foreground">
                  {getInitials(name || user.name)}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={isBusy}
              aria-label="Upload profile photo"
              title="Upload profile photo"
              className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border bg-background text-foreground shadow-sm transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploadingAvatar ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Camera className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <div className="min-w-0 space-y-1">
            <CardTitle className="truncate">
              {profile?.name || user.name}
            </CardTitle>
            <CardDescription className="truncate">{user.email}</CardDescription>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary" className="text-xs">
                {getRoleLabel(effectiveRole)}
              </Badge>
              {profile?.isActive === false && (
                <Badge
                  variant="outline"
                  className="border-rose-500/30 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300"
                >
                  Deactivated
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="flex items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {loadingProfile && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Loading latest profile details...
              </div>
            )}

            {/* Personal Info */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="profile-email">Email Address</Label>
                <Input
                  id="profile-email"
                  type="email"
                  value={user.email}
                  disabled
                  readOnly
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-name">Full Name</Label>
                <Input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={isBusy}
                  required
                />
              </div>

              {/* Profile Photo Upload + Optional URL */}
              <div className="space-y-2">
                <Label htmlFor="profile-image">Profile Photo (Optional)</Label>

                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(e) => void handleFileUpload(e, "avatar")}
                  disabled={isBusy}
                  className="hidden"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={isBusy}
                    className="gap-2"
                  >
                    {uploadingAvatar ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4" />
                        Upload Photo
                      </>
                    )}
                  </Button>

                  {trimmedImagePreview && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setAvatarErrorUrl(null);
                        setImage("");
                        setSuccess(null);
                      }}
                      disabled={isBusy}
                      className="gap-1.5 text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-3.5 w-3.5" />
                      Remove
                    </Button>
                  )}

                  <span className="text-xs text-muted-foreground">
                    JPG, PNG, WebP, or GIF (max 4 MB)
                  </span>
                </div>

                <Input
                  id="profile-image"
                  type="url"
                  placeholder="Or paste an image URL (https://example.com/avatar.jpg)"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  disabled={isBusy}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="profile-phone"
                    className="flex items-center gap-1.5"
                  >
                    <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                    Contact Number
                  </Label>
                  <Input
                    id="profile-phone"
                    type="tel"
                    maxLength={30}
                    placeholder="+880 17XX-XXXXXX"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    disabled={isBusy}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="profile-address"
                    className="flex items-center gap-1.5"
                  >
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                    Address
                  </Label>
                  <Input
                    id="profile-address"
                    type="text"
                    maxLength={300}
                    placeholder="House, Road, Area, City"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    disabled={isBusy}
                  />
                </div>
              </div>
            </div>

            {/* Manager Business Profile Section */}
            {isManager && (
              <div className="space-y-4 border-t pt-5">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-primary" />
                  <div>
                    <h2 className="text-sm font-semibold">
                      Catering Business Profile
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Visible to administrators when reviewing your catering
                      account.
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="business-name">Business Name</Label>
                  <Input
                    id="business-name"
                    type="text"
                    maxLength={120}
                    placeholder="e.g. Royal Feast Catering"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    disabled={isBusy}
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="business-description">
                      Business Description
                    </Label>
                    <span className="text-xs text-muted-foreground">
                      {description.length}/1000
                    </span>
                  </div>
                  <textarea
                    id="business-description"
                    rows={4}
                    maxLength={1000}
                    placeholder="Describe your catering specialties, cuisines, and event capacity..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={isBusy}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>

                {/* Business Image Upload + Optional URL */}
                <div className="space-y-2">
                  <Label htmlFor="business-image">
                    Business Logo / Cover Image (Optional)
                  </Label>

                  <input
                    ref={businessInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => void handleFileUpload(e, "business")}
                    disabled={isBusy}
                    className="hidden"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => businessInputRef.current?.click()}
                      disabled={isBusy}
                      className="gap-2"
                    >
                      {uploadingBusinessImage ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="h-4 w-4" />
                          Upload Image
                        </>
                      )}
                    </Button>

                    {trimmedBusinessPreview && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setBusinessErrorUrl(null);
                          setBusinessImage("");
                          setSuccess(null);
                        }}
                        disabled={isBusy}
                        className="gap-1.5 text-muted-foreground hover:text-destructive"
                      >
                        <X className="h-3.5 w-3.5" />
                        Remove
                      </Button>
                    )}

                    <span className="text-xs text-muted-foreground">
                      JPG, PNG, WebP, or GIF (max 4 MB)
                    </span>
                  </div>

                  <Input
                    id="business-image"
                    type="url"
                    placeholder="Or paste an image URL (https://example.com/business-logo.jpg)"
                    value={businessImage}
                    onChange={(e) => setBusinessImage(e.target.value)}
                    disabled={isBusy}
                  />

                  {showBusinessPreview && (
                    <div className="pt-2">
                      <div className="relative h-24 w-24 overflow-hidden rounded-lg border bg-muted">
                        <Image
                          src={trimmedBusinessPreview}
                          alt={businessName.trim() || "Business preview"}
                          fill
                          sizes="96px"
                          className="object-cover"
                          unoptimized={isGifUrl(trimmedBusinessPreview)}
                          onError={() =>
                            setBusinessErrorUrl(trimmedBusinessPreview)
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            <Button type="submit" disabled={isBusy} className="gap-2">
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Changes
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}