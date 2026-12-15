import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tabAccessibilityLabel, tabBarOptions, tabIcon } from '@/components/ui/tabBar';

const TABS = [
  { name: 'index', title: 'Home', icon: tabIcon('home-outline') },
  { name: 'orders', title: 'Delivery', icon: tabIcon('cube-outline') },
  { name: 'profile', title: 'Profile', icon: tabIcon('person-outline') },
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
