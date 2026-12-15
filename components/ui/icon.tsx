import type { ComponentProps, ReactNode } from 'react';
import { Ionicons } from '@expo/vector-icons';

export type IoniconName = ComponentProps<typeof Ionicons>['name'];

/**
 * How a component is told which icon to draw: an Ionicons glyph name, or a
 * function that draws any icon in the colour and size it is handed. The function
 * form is what lets a MaterialIcons glyph or the `DroneIcon` be used:
 *
 *   icon="add"
 *   icon={({ color, size }) => <MaterialIcons name="inventory-2" color={color} size={size} />}
 *   icon={DroneIcon}
 */
export type IconSpec = IoniconName | ((props: { color: string; size: number }) => ReactNode);

export function renderIcon(icon: IconSpec | undefined, color: string, size: number): ReactNode {
  if (icon == null) return null;
  if (typeof icon === 'function') return icon({ color, size });
  return <Ionicons name={icon} size={size} color={color} />;
}
