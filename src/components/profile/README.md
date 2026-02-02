# Profile Components

Reusable profile components for use across all dashboard modules.

## Components

### 1. UserProfileMenu

A dropdown menu component that displays user information and provides access to profile actions.

#### Basic Usage

```tsx
import { UserProfileMenu } from "@/components/profile/user-profile-menu";

// In your header component
<UserProfileMenu
  profileRoute="/dashboard/accounting/profile"
  settingsRoute="/dashboard/accounting/settings"
/>
```

#### Props

- `menuItems?: ProfileMenuItem[]` - Custom menu items to display
- `profileRoute?: string` - Route to profile page
- `settingsRoute?: string` - Route to settings page
- `showProfileLink?: boolean` - Show profile link (default: true)
- `showSettingsLink?: boolean` - Show settings link (default: true)
- `variant?: "default" | "compact" | "minimal"` - Display variant
- `className?: string` - Additional CSS classes
- `align?: "start" | "center" | "end"` - Popover alignment (default: "end")

#### Example with Custom Menu Items

```tsx
import { UserProfileMenu, ProfileMenuItem } from "@/components/profile/user-profile-menu";
import { MessageSquare, HelpCircle } from "lucide-react";

const customMenuItems: ProfileMenuItem[] = [
  {
    label: "Contact Admin",
    icon: <MessageSquare className="h-4 w-4" />,
    href: "/dashboard/accounting/contact-admin",
  },
  {
    label: "Help & Support",
    icon: <HelpCircle className="h-4 w-4" />,
    onClick: () => {
      // Handle help action
    },
  },
];

<UserProfileMenu
  profileRoute="/dashboard/accounting/profile"
  menuItems={customMenuItems}
/>
```

#### Variants

- **default**: Full display with avatar, name, role, and dropdown arrow
- **compact**: Avatar with dropdown arrow (name/role hidden on small screens)
- **minimal**: Just the avatar icon

### 2. ProfilePage

A full profile page component for viewing and editing user information.

#### Basic Usage

```tsx
import { ProfilePage } from "@/components/profile/profile-page";

// In your profile page route
export default function ProfilePageRoute() {
  const handleSave = async (data: Partial<User>) => {
    // Implement your save logic
    await updateUserProfile(data);
  };

  return (
    <ProfilePage
      allowEdit={true}
      onSave={handleSave}
      onBack={() => router.back()}
    />
  );
}
```

#### Props

- `onBack?: () => void` - Handler for back button
- `allowEdit?: boolean` - Enable edit functionality (default: false)
- `onSave?: (data: Partial<User>) => Promise<void>` - Save handler for edits

## Integration Examples

### Front Desk Header

```tsx
import { UserProfileMenu } from "@/components/profile/user-profile-menu";

export function FrontDeskHeader() {
  return (
    <header>
      {/* ... other header content ... */}
      <UserProfileMenu
        profileRoute="/dashboard/front-desk/profile"
        variant="default"
      />
    </header>
  );
}
```

### Engineer Header

```tsx
import { UserProfileMenu, ProfileMenuItem } from "@/components/profile/user-profile-menu";
import { MessageSquare } from "lucide-react";

export function EngineerHeader() {
  const menuItems: ProfileMenuItem[] = [
    {
      label: "Contact Admin",
      icon: <MessageSquare className="h-4 w-4" />,
      href: "/dashboard/engineer/contact-admin",
    },
  ];

  return (
    <header>
      {/* ... other header content ... */}
      <UserProfileMenu
        profileRoute="/dashboard/engineer/profile"
        menuItems={menuItems}
        variant="compact"
      />
    </header>
  );
}
```

### Super Admin Header

```tsx
import { UserProfileMenu } from "@/components/profile/user-profile-menu";

export function SuperAdminHeader() {
  return (
    <header>
      {/* ... other header content ... */}
      <UserProfileMenu
        profileRoute="/dashboard/super-admin/profile"
        settingsRoute="/dashboard/super-admin/settings"
        variant="default"
      />
    </header>
  );
}
```

## Profile Page Route Example

```tsx
// app/dashboard/accounting/profile/page.tsx
"use client";

import { ProfilePage } from "@/components/profile/profile-page";
import { useRouter } from "next/navigation";
import { updateUserProfile } from "@/api/userApi"; // Your API function

export default function AccountingProfilePage() {
  const router = useRouter();

  const handleSave = async (data: Partial<User>) => {
    try {
      await updateUserProfile(data);
      // Optionally refresh user data
    } catch (error) {
      throw error; // Will be caught by ProfilePage
    }
  };

  return (
    <ProfilePage
      allowEdit={true}
      onSave={handleSave}
      onBack={() => router.push("/dashboard/accounting")}
    />
  );
}
```

## Features

- ✅ Automatic user data fetching via `useAuth` hook
- ✅ Responsive design (mobile-friendly)
- ✅ Avatar with fallback initials
- ✅ User information display (name, role, email, phone, branch)
- ✅ Customizable menu items
- ✅ Logout functionality
- ✅ Profile page with edit capability
- ✅ Loading states
- ✅ Error handling
- ✅ Toast notifications

## Styling

The components use Tailwind CSS and shadcn/ui components. They automatically adapt to your theme (light/dark mode).

