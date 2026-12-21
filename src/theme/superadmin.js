// Shared design tokens for every Super Admin screen.
// Keep every visual decision (color, type scale, icon size, radius, spacing)
// here so Dashboard / Manage / directory pages / Settings stay identical.

export const superAdminColors = {
  background: "#F1F4F9",
  navy: "#1C3A60",
  text: "#172A45",
  secondary: "#586F8C",
  muted: "#7C899A",
  blue: "#2D63FF",
  blueDark: "#2D63D8",
  border: "#DCE6F2",
  lightBlue: "#E8F0FF",
  white: "#FFFFFF",
  activeBackground: "#E5F5EF",
  activeText: "#167552",
  inactiveBackground: "#F0F4F8",
  error: "#B91C1C",
};

// Canonical type scale. Pages must not override these with ad-hoc sizes.
export const superAdminType = {
  eyebrow: { fontSize: 11, fontWeight: "800", letterSpacing: 0.3 },
  title: { fontSize: 31, lineHeight: 39, fontWeight: "800" },
  subtitle: { fontSize: 14, lineHeight: 20 },
  sectionTitle: { fontSize: 16, lineHeight: 22, fontWeight: "800" },
  sectionSubtitle: { fontSize: 12, lineHeight: 17 },
  cardTitle: { fontSize: 15, lineHeight: 20, fontWeight: "800" },
  cardMeta: { fontSize: 12, lineHeight: 17 },
  body: { fontSize: 14, lineHeight: 20 },
  label: { fontSize: 13, lineHeight: 18, fontWeight: "700" },
  bodyStrong: { fontSize: 13, lineHeight: 18, fontWeight: "700" },
  pill: { fontSize: 10, lineHeight: 14, fontWeight: "800" },
  brand: { fontSize: 15, lineHeight: 20, fontWeight: "800" },
  brandCaption: {
    fontSize: 9,
    lineHeight: 12,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
};

// Canonical icon sizes.
export const superAdminIcons = {
  brand: 21,
  card: 21,
  search: 20,
  action: 18,
  tool: 17,
  chevron: 20,
  back: 20,
  more: 20,
  profile: 19,
  tab: 18,
};

// Canonical shape / spacing values.
export const superAdminShape = {
  pagePaddingX: 19,
  pagePaddingTop: 20,
  pagePaddingBottom: 22,
  cardRadius: 17,
  cardPadding: 13,
  inputHeight: 45,
  inputRadius: 12,
  buttonHeight: 44,
  buttonRadius: 12,
  iconWrapSize: 40,
  iconWrapRadius: 12,
  gap: 12,
};

export const superAdminStatus = {
  activeBackground: superAdminColors.activeBackground,
  activeText: superAdminColors.activeText,
  inactiveBackground: superAdminColors.inactiveBackground,
  inactiveText: superAdminColors.secondary,
};
