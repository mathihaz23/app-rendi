import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Icon } from 'react-native-elements';
import HomeScreen from '../screens/HomeScreen';
import CreateRendicionScreen from '../screens/CreateRendicionScreen';
import AdminUsersScreen from '../screens/AdminUsersScreen';
import { useAuth } from '../hooks/AuthContext';
import { View, Text, TouchableOpacity } from 'react-native';

const Tab = createBottomTabNavigator();

const HeaderRight = ({ navigation }) => {
  const { signOut, role } = useAuth();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {role === 'contabilidad' && (
        <TouchableOpacity onPress={() => navigation.navigate('AdminUsers')} style={{ marginRight: 16 }}>
          <Text style={{ color: '#0A84FF', fontWeight: '600' }}>Admin</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity onPress={signOut} style={{ marginRight: 12 }}>
        <Text style={{ color: '#0A84FF', fontWeight: '600' }}>Salir</Text>
      </TouchableOpacity>
    </View>
  );
};

export default function MainTabs() {
  const { role } = useAuth();
  return (
    <Tab.Navigator
      screenOptions={({ navigation, route }) => ({
        headerRight: () => <HeaderRight navigation={navigation} />,
        tabBarActiveTintColor: '#0A84FF',
        tabBarStyle: { height: 56 },
        tabBarIcon: ({ color, size }) => {
          // Default icon per route
          let name = 'home';
          if (route.name === 'Home') name = 'home';
          if (route.name === 'Nueva') name = 'add-circle-outline';
          if (route.name === 'AdminUsers') name = 'admin-panel-settings';
          return <Icon name={name} color={color} size={size || 24} />;
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: role === 'jefe' ? 'En revisión' : role === 'contabilidad' ? 'Autorizado' : 'Mis Rendiciones',
        }}
      />

      {role === 'empleado' && (
        <Tab.Screen
          name="Nueva"
          component={CreateRendicionScreen}
          options={{ title: 'Nueva' }}
        />
      )}

      {role === 'contabilidad' && (
        <Tab.Screen
          name="AdminUsers"
          component={AdminUsersScreen}
          options={{ title: 'Admin' }}
        />
      )}
    </Tab.Navigator>
  );
}