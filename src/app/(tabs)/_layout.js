// ═══════════════════════════════════════════════════════════
// الهيكل الرئيسي — شريط تبويبات سفلي بست شاشات
//
// منقول من lib/screens/main_shell.dart في فلاتر.
// expo-router بيعمل لكل تبويب ملف في فولدر (tabs) هنا.
// ═══════════════════════════════════════════════════════════

import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Strings } from '../../lib/strings';
import { Colors, Fonts } from '../../lib/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: { fontFamily: Fonts.semiBold, fontSize: 10.5 },
        tabBarItemStyle: { paddingVertical: 4 },
        tabBarStyle: { borderTopColor: Colors.border },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: Strings.homeTab,
          tabBarIcon: ({ color }) => <Ionicons name="home" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="medications"
        options={{
          title: Strings.medicationsTab,
          tabBarIcon: ({ color }) => <Ionicons name="medical" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="water"
        options={{
          title: Strings.waterTab,
          tabBarIcon: ({ color }) => <Ionicons name="water" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="health"
        options={{
          title: Strings.healthTab,
          tabBarIcon: ({ color }) => <Ionicons name="pulse" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="appointments"
        options={{
          title: Strings.appointmentsTab,
          tabBarIcon: ({ color }) => <Ionicons name="calendar" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: Strings.historyTab,
          tabBarIcon: ({ color }) => <Ionicons name="time" size={24} color={color} />,
        }}
      />
    </Tabs>
  );
}
