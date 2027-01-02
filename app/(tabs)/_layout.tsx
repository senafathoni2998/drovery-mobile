import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tabAccessibilityLabel, tabBarOptions, tabIcon } from '@/components/ui/tabBar';
import { t } from '@/i18n';

const TABS = [
  { name: 'index', get title() { return t('Home'); }, icon: tabIcon('home-outline') },
  { name: 'orders', get title() { return t('Delivery'); }, icon: tabIcon('cube-outline') },
  { name: 'profile', get title() { return t('Profile'); }, icon: tabIcon('person-outline') },
];

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs screenOptions={tabBarOptions(insets.bottom)}>
      {TABS.map((tab, index) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: tab.icon,
            tabBarAccessibilityLabel: tabAccessibilityLabel(tab.title, index, TABS.length),
          }}
        />
      ))}
    </Tabs>
  );
}
