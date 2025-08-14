import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableWithoutFeedback,
  Keyboard,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';
import { Input, Button, Text, Icon } from 'react-native-elements';
import { useAuth } from '../hooks/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { showToast } from '../utils/toast';

const LoginScreen = ({ navigation }) => {
  const { signIn, register } = useAuth();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      showToast('warning', 'Campos incompletos', 'Ingresa email y contraseña.');
      return;
    }
    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      showToast('success', 'Sesión iniciada', 'Bienvenido(a).');
      // Navegación es controlada por AppNavigator según estado de auth
    } catch (e) {
      console.error('Login error', e);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast('danger', 'Error al iniciar sesión', e?.message ?? 'Revisa tus credenciales.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async () => {
    if (!email || !password) {
      Alert.alert('Campos incompletos', 'Ingresa email y contraseña.');
      return;
    }
    setSubmitting(true);
    try {
      await register(email.trim(), password);
      Alert.alert('Cuenta creada', 'Se creó tu cuenta y has iniciado sesión.');
    } catch (e) {
      console.error('Register error', e);
      Alert.alert('Error de registro', e?.message ?? 'No fue posible crear la cuenta.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f5f5f5' }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={80}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.container}>
              <Text h3 style={styles.title}>Iniciar Sesión</Text>
              <Input
                placeholder="Email"
                leftIcon={{ type: 'font-awesome', name: 'envelope' }}
                onChangeText={setEmail}
                value={email}
                keyboardType="email-address"
                autoCapitalize="none"
                containerStyle={styles.inputContainer}
              />
              <Input
                placeholder="Contraseña"
                leftIcon={{ type: 'font-awesome', name: 'lock' }}
                onChangeText={setPassword}
                value={password}
                secureTextEntry
                containerStyle={styles.inputContainer}
              />
              <Button
                title={submitting ? 'Entrando...' : 'Entrar'}
                buttonStyle={styles.button}
                onPress={handleLogin}
                disabled={submitting}
              />
              {/* FAB de Crear cuenta en esquina inferior derecha */}
              <View style={[styles.fab, { bottom: insets.bottom + 16 }]}>
                <TouchableOpacity
                  style={styles.fabCircle}
                  onPress={() => navigation.navigate('Register')}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Crear cuenta"
                  disabled={submitting}
                >
                  <Icon name="person-add" color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    marginBottom: 40,
    color: '#333',
  },
  inputContainer: {
    width: '100%',
    marginBottom: 15,
  },
  button: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 10,
  },
  registerButtonText: {
    color: '#0A84FF',
    marginTop: 10,
  },
  fab: {
    position: 'absolute',
    right: 16,
  },
  fabCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#0A84FF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 3.5,
    shadowOffset: { width: 0, height: 3 },
  },
});

export default LoginScreen;
