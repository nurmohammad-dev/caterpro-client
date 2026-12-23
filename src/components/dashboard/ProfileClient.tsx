"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Loader2,
  MapPin,
  Phone,
  Save,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

export function ProfileClient() {
  const router = useRouter();
  const { data: session, refetch } = useSession();
  const user = session?.user;
  const sessionRole = getUserRole(user);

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

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const effectiveRole: TUserRole = profile?.role ?? sessionRole;
  const isManager = effectiveRole === "manager";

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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) return;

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

  const trimmedBusinessPreview = businessImage.trim();
  const showBusinessPreview =
    Boolean(trimmedBusinessPreview) && isValidImageUrl(trimmedBusinessPreview);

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
          <Avatar className="h-16 w-16">
            <AvatarImage
              src={
                isValidImageUrl(image.trim())
                  ? image.trim() || user.image || undefined
                  : user.image || undefined
              }
              alt={name || user.name || "User"}
            />
            <AvatarFallback className="text-lg">
              {getInitials(name || user.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 space-y-1">
            <CardTitle className="truncate">{profile?.name || user.name}</CardTitle>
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
                  disabled={loadingProfile || saving}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-image">
                  Avatar Image URL (Optional)
                </Label>
                <Input
                  id="profile-image"
                  type="url"
                  placeholder="https://example.com/avatar.jpg"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  disabled={loadingProfile || saving}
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
                    disabled={loadingProfile || saving}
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
                    disabled={loadingProfile || saving}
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
                    disabled={loadingProfile || saving}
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
                    disabled={loadingProfile || saving}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="business-image">
                    Business Logo / Cover Image URL (Optional)
                  </Label>
                  <Input
                    id="business-image"
                    type="url"
                    placeholder="https://example.com/business-logo.jpg"
                    value={businessImage}
                    onChange={(e) => setBusinessImage(e.target.value)}
                    disabled={loadingProfile || saving}
                  />

                  {showBusinessPreview && (
                    <div className="pt-2">
                      <img
                        src={trimmedBusinessPreview}
                        alt={businessName.trim() || "Business preview"}
                        className="h-24 w-24 rounded-lg border object-cover"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            <Button
              type="submit"
              disabled={loadingProfile || saving}
              className="gap-2"
            >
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