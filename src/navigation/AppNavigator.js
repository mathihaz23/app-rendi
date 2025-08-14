import React from 'react';
import { View, ActivityIndicator, TouchableOpacity, Text } from 'react-native';
import { createStackNavigator } from '@react-navigation/stack';
import LoginScreen from '../screens/LoginScreen';
import HomeScreen from '../screens/HomeScreen';
import CreateRendicionScreen from '../screens/CreateRendicionScreen';
import RegisterScreen from '../screens/RegisterScreen';
import AdminUsersScreen from '../screens/AdminUsersScreen';
import MainTabs from './MainTabs';
import { useAuth } from '../hooks/AuthContext';
import EditRendicionScreen from '../screens/EditRendicionScreen';

const Stack = createStackNavigator();

const LogoutButton = () => {
  const { signOut } = useAuth();
  return (
    <TouchableOpacity onPress={signOut} style={{ marginRight: 12 }}>
      <Text style={{ color: '#0A84FF', fontWeight: '600' }}>Salir</Text>
    </TouchableOpacity>
  );
};

const AppNavigator = () => {
  const { user, initializing, role } = useAuth();

  if (initializing) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <Stack.Navigator>
      {user ? (
        <>
          <Stack.Screen
            name="Main"
            component={MainTabs}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="CreateRendicion"
            component={CreateRendicionScreen}
            options={{ title: 'Nueva Rendición' }}
          />
          <Stack.Screen
            name="EditRendicion"
            component={EditRendicionScreen}
            options={{ title: 'Editar Rendición' }}
          />
        </>
      ) : (
        <>
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Register"
            component={RegisterScreen}
            options={{ title: 'Crear cuenta' }}
          />
        </>
      )}
    </Stack.Navigator>
  );
};

export default AppNavigator;
