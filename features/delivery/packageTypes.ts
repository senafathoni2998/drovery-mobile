import type { MaterialIcons } from '@expo/vector-icons';
import { t } from '@/i18n';

export interface PackageType {
  id: string;
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
}

/** What can be in a package, by the ids of the server. */
export const PACKAGE_TYPES: PackageType[] = [
  { id: 'food', get label() { return t('Food'); }, icon: 'restaurant' },
  { id: 'document', get label() { return t('Document'); }, icon: 'description' },
  { id: 'fragile', get label() { return t('Fragile'); }, icon: 'wine-bar' },
  { id: 'electronics', get label() { return t('Electronics'); }, icon: 'devices' },
  { id: 'clothing', get label() { return t('Clothing'); }, icon: 'checkroom' },
  { id: 'healthcare', get label() { return t('Healthcare'); }, icon: 'medical-services' },
  { id: 'other', get label() { return t('Other'); }, icon: 'category' },
];

export const PACKAGE_SIZES = ['Small', 'Medium', 'Large', 'XL'] as const;
