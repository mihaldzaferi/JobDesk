import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '@/lib/theme';
import { View } from 'react-native';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

function TabIcon({ outlineName, focused }: { outlineName: IconName; focused: boolean }) {
  const name = (focused ? outlineName.replace('-outline', '') : outlineName) as IconName;
  return (
    <View
      style={{
        width: 36,
        height: 28,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: focused ? colors.primaryLight : 'transparent',
      }}
    >
      <Ionicons name={name} size={20} color={focused ? colors.primary : colors.neutral[400]} />
    </View>
  );
}

export default function MainLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.neutral[400],
        tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.neutral[200] },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="dashboard/index"
        options={{ title: 'Dashboard', tabBarIcon: ({ focused }) => <TabIcon outlineName="home-outline" focused={focused} /> }}
      />
      <Tabs.Screen
        name="tasks/index"
        options={{ title: 'Tasks', tabBarIcon: ({ focused }) => <TabIcon outlineName="checkmark-circle-outline" focused={focused} /> }}
      />
      <Tabs.Screen name="tasks/[id]" options={{ href: null }} />
      <Tabs.Screen name="tasks/new" options={{ href: null }} />
      <Tabs.Screen
        name="inbox/index"
        options={{ title: 'Inbox', tabBarIcon: ({ focused }) => <TabIcon outlineName="mail-outline" focused={focused} /> }}
      />
      <Tabs.Screen name="inbox/[id]" options={{ href: null }} />
      <Tabs.Screen
        name="settings/index"
        options={{ title: 'Settings', tabBarIcon: ({ focused }) => <TabIcon outlineName="settings-outline" focused={focused} /> }}
      />
    </Tabs>
  );
}
