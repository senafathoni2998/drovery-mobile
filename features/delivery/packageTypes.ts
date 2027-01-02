import type { MaterialIcons } from '@expo/vector-icons';

export interface PackageType {
  id: string;
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
}

/** What can be in a package, by the ids of the server. */
export const PACKAGE_TYPES: PackageType[] = [
  { id: 'food', label: 'Food', icon: 'restaurant' },
  { id: 'document', label: 'Document', icon: 'description' },
  { id: 'fragile', label: 'Fragile', icon: 'wine-bar' },
  { id: 'electronics', label: 'Electronics', icon: 'devices' },
  { id: 'clothing', label: 'Clothing', icon: 'checkroom' },
  { id: 'healthcare', label: 'Healthcare', icon: 'medical-services' },
  { id: 'other', label: 'Other', icon: 'category' },
];

export const PACKAGE_SIZES = ['Small', 'Medium', 'Large', 'XL'] as const;
