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
} from 'react-native';
import { Input, Button, Text } from 'react-native-elements';
import { useAuth } from '../hooks/AuthContext';
import { db, functions } from '../config/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import * as Haptics from 'expo-haptics';
import { showToast } from '../utils/toast';

const RegisterScreen = ({ navigation }) => {
  const { register, user } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rut, setRut] = useState('');
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [area, setArea] = useState('');
  const [roleCode, setRoleCode] = useState(''); // Código de rol (opcional)
  const [submitting, setSubmitting] = useState(false);

  // Validación básica de Email y RUT (Chile)
  const [emailError, setEmailError] = useState('');
  const [rutError, setRutError] = useState('');

  const validateEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  const cleanRut = (r) => r.replace(/\./g, '').replace(/-/g, '').toUpperCase();
  const validateRut = (val) => {
    const r = cleanRut(val);
    if (r.length < 2) return false;
    const body = r.slice(0, -1);
    const dv = r.slice(-1);
    let sum = 0;
    let mul = 2;
    for (let i = body.length - 1; i >= 0; i--) {
      sum += parseInt(body[i], 10) * mul;
      mul = mul === 7 ? 2 : mul + 1;
    }
    const res = 11 - (sum % 11);
    const dvCalc = res === 11 ? '0' : res === 10 ? 'K' : String(res);
    return dvCalc === dv;
  };

  const handleRegister = async () => {
    // Validaciones previas
    if (!email || !password || !rut || !nombreCompleto || !area) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      showToast('warning', 'Campos incompletos', 'Completa Email, Contraseña, RUT, Nombre y Área.');
      return;
    }
    if (!validateEmail(email.trim())) {
      setEmailError('Email inválido');
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      showToast('warning', 'Email inválido', 'Revisa el formato de tu correo.');
      return;
    } else {
      setEmailError('');
    }
    if (!validateRut(rut)) {
      setRutError('RUT inválido');
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      showToast('warning', 'RUT inválido', 'Ejemplo válido: 12.345.678-5');
      return;
    } else {
      setRutError('');
    }

    setSubmitting(true);
    try {
      const cred = await register(email.trim(), password);
      const uid = cred?.user?.uid;

      // Crear perfil base
      if (uid) {
        await setDoc(
          doc(db, 'users', uid),
          {
            userId: uid,
            email: email.trim(),
            rut: cleanRut(rut),
            nombreCompleto: nombreCompleto.trim(),
            area: area.trim(),
            rol: 'empleado', // por defecto
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }

      // Si se ingresó código, delegar asignación de rol al backend seguro
      const code = (roleCode || '').trim();
      if (code && uid) {
        try {
          const assignRole = httpsCallable(functions, 'assignRole');
          const res = await assignRole({ targetUid: uid, code });
          const r = res?.data?.role || 'empleado';
          showToast('success', 'Rol asignado', `Se asignó: ${r}`);
        } catch (e) {
          console.warn('assignRole error', e);
          showToast('warning', 'Código inválido', 'No se pudo validar el código, quedas como empleado.');
        }
      }

      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      showToast('success', 'Cuenta creada', 'Sesión iniciada correctamente.');
      // Navegación por estado de auth
    } catch (e) {
      console.error('Register error', e);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast('danger', 'Error de registro', e?.message ?? 'No fue posible crear la cuenta.');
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
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <View style={styles.container}>
              <Text h3 style={styles.title}>Crear cuenta</Text>

              <Input
                placeholder="Email"
                leftIcon={{ type: 'font-awesome', name: 'envelope' }}
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={(t) => {
                  setEmail(t);
                  if (emailError && validateEmail(t)) setEmailError('');
                }}
                errorMessage={emailError || undefined}
                containerStyle={styles.inputContainer}
              />
              <Input
                placeholder="Contraseña"
                leftIcon={{ type: 'font-awesome', name: 'lock' }}
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                containerStyle={styles.inputContainer}
              />
              <Input
                placeholder="RUT"
                leftIcon={{ type: 'font-awesome', name: 'id-card' }}
                autoCapitalize="characters"
                value={rut}
                onChangeText={(t) => {
                  setRut(t);
                  if (rutError && validateRut(t)) setRutError('');
                }}
                errorMessage={rutError || undefined}
                containerStyle={styles.inputContainer}
              />
              <Input
                placeholder="Nombre completo"
                leftIcon={{ type: 'font-awesome', name: 'user' }}
                value={nombreCompleto}
                onChangeText={setNombreCompleto}
                containerStyle={styles.inputContainer}
              />
              <Input
                placeholder="Área"
                leftIcon={{ type: 'font-awesome', name: 'briefcase' }}
                value={area}
                onChangeText={setArea}
                containerStyle={styles.inputContainer}
              />
              <Input
                placeholder="Código de rol (opcional) ej: JEFE2024 / CONTAB2024"
                leftIcon={{ type: 'font-awesome', name: 'key' }}
                value={roleCode}
                onChangeText={setRoleCode}
                autoCapitalize="characters"
                containerStyle={styles.inputContainer}
              />

              <Button
                title={submitting ? 'Registrando...' : 'Registrarse'}
                buttonStyle={styles.button}
                onPress={handleRegister}
                disabled={submitting}
              />
              <Button
                title="Ya tengo cuenta"
                type="clear"
                titleStyle={styles.link}
                onPress={() => navigation.navigate('Login')}
                disabled={submitting}
              />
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
  },
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
  },
  title: {
    marginBottom: 24,
    textAlign: 'center',
    color: '#333',
  },
  inputContainer: {
    width: '100%',
    marginBottom: 12,
  },
  button: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  link: {
    color: '#007bff',
    marginTop: 10,
  },
});

export default RegisterScreen;