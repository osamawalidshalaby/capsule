// ═══════════════════════════════════════════════════════════
// الهيكل الرئيسي — شريط تبويبات سفلي بست شاشات
//
// منقول من lib/screens/main_shell.dart في فلاتر.
// expo-router بيعمل لكل تبويب ملف في فولدر (tabs) هنا.
//
// الأيقونة النشطة بتقعد في دايرة خفيفة عشان تعرف مكانك بسرعة،
// والأيقونات نفسها بتتبدل بين outline و solid حسب التبويب.
// ═══════════════════════════════════════════════════════════

import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Strings } from '../../lib/strings';
import { Colors, Fonts, Spacing } from '../../lib/theme';

// أيقونة التبويب — شكل بسيط + دايرة خلفية لما يكون نشط
function TabIcon({ name, focused, color }) {
  return (
    <View
      style={{
        width: 36,
        height: 28,
        borderRadius: Spacing.radiusFull,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: focused ? Colors.primaryLight : 'transparent',
      }}
    >
      <Ionicons name={name} size={22} color={focused ? Colors.primaryDark : color} />
    </View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primaryDark,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: {
          fontFamily: Fonts.semiBold,
          fontSize: 11,
          marginTop: 1,
        },
        tabBarItemStyle: { paddingTop: 4 },
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopWidth: 0,
          height: 60 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 6),
          paddingTop: 6,
          elevation: 14,
          shadowColor: '#16302C',
          shadowOpacity: 0.08,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: -4 },
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: Strings.homeTab,
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={focused ? 'home' : 'home-outline'} focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="medications"
        options={{
          title: Strings.medicationsTab,
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={focused ? 'medical' : 'medical-outline'} focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="water"
        options={{
          title: Strings.waterTab,
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={focused ? 'water' : 'water-outline'} focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="health"
        options={{
          title: Strings.healthTab,
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={focused ? 'pulse' : 'pulse-outline'} focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="appointments"
        options={{
          title: Strings.appointmentsTab,
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={focused ? 'calendar' : 'calendar-outline'} focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: Strings.historyTab,
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name={focused ? 'time' : 'time-outline'} focused={focused} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
