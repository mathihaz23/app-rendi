import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Alert,
  Image,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
  TouchableWithoutFeedback,
  Keyboard,
  SafeAreaView,
} from 'react-native';
import { Input, Button, Text } from 'react-native-elements';
import * as ImagePicker from 'expo-image-picker';
import { Camera } from 'expo-camera';
import DateTimePicker from '@react-native-community/datetimepicker';
import { auth, db, storage, isConfigured } from '../config/firebase';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { uploadUri } from '../utils/storage';

const CreateRendicionScreen = ({ navigation }) => {
  const [nombreRendicion, setNombreRendicion] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [montoTotal, setMontoTotal] = useState('');
  const [tipoGasto, setTipoGasto] = useState('');
  const [tipoDocumento, setTipoDocumento] = useState('Boleta'); // 'Boleta' | 'Factura'
  const [fechaGasto, setFechaGasto] = useState(new Date());
  const [showDate, setShowDate] = useState(false);

  const [image, setImage] = useState(null);
  const [hasCameraPermission, setHasCameraPermission] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      const cameraStatus = await Camera.requestCameraPermissionsAsync();
      setHasCameraPermission(cameraStatus.status === 'granted');
      const imagePickerStatus = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (imagePickerStatus.status !== 'granted') {
        Alert.alert(
          'Permisos requeridos',
          'Se necesita acceso a la galería de imágenes para poder seleccionar fotos.'
        );
      }
    })();
  }, []);

  const onChangeDate = (_, selectedDate) => {
    const currentDate = selectedDate || fechaGasto;
    setShowDate(Platform.OS === 'ios');
    setFechaGasto(currentDate);
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso denegado', 'Necesitamos permiso para acceder a tus fotos.');
      return;
    }
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    if (hasCameraPermission === false) {
      Alert.alert('Permiso de Cámara', 'Necesitamos tu permiso para acceder a la cámara.');
      return;
    }
    let result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const fmtDate = (d) => {
    try {
      return d.toLocaleDateString();
    } catch {
      return '';
    }
  };

  const handleCreateRendicion = async () => {
    if (!isConfigured) {
      Alert.alert('Configurar Firebase', 'Agrega tus credenciales en app.json > extra.firebase para habilitar el guardado.');
      return;
    }
    if (!nombreRendicion || !descripcion || !tipoGasto || !montoTotal) {
      Alert.alert('Error', 'Por favor, completa todos los campos requeridos.');
      return;
    }
    if (tipoDocumento === 'Factura' && !image) {
      Alert.alert('Documento requerido', 'Para Factura debes cargar la imagen de la factura.');
      return;
    }
    if (tipoDocumento === 'Boleta' && !image) {
      // Para MVP: si es Boleta, requerimos al menos un documento (boleta o voucher). Usamos una sola imagen.
      Alert.alert('Documento requerido', 'Para Boleta debes cargar al menos boleta o voucher.');
      return;
    }

    setSubmitting(true);
    try {
      const uid = auth?.currentUser?.uid || 'anon';
      let urlBoleta = null;
      let urlFactura = null;
      let urlVoucher = null;

      if (image) {
        const path = `rendiciones/${uid}/${Date.now()}/${tipoDocumento.toLowerCase()}.jpg`;
        const url = await uploadUri(storage, image, path);
        if (tipoDocumento === 'Factura') {
          urlFactura = url;
        } else {
          // Boleta: consideramos esta imagen como boleta (o voucher en un futuro UI con ambos)
          urlBoleta = url;
        }
      }

      const doc = {
        userId: uid,
        rutEmpleado: '',
        nombreEmpleado: '',
        areaEmpleado: '',
        fechaGasto, // Firestore acepta Date y lo serializa a Timestamp
        tipoGasto,
        tipoDocumento,
        estado: 'En revisión',
        montoTotal: parseFloat(montoTotal) || 0,
        observacion: descripcion || '',
        urlVoucher: urlVoucher,
        urlBoleta: urlBoleta,
        urlFactura: urlFactura,
        nombreRendicion,
        createdAt: serverTimestamp(),
      };

      await addDoc(collection(db, 'rendiciones'), doc);
      Alert.alert('Éxito', 'Rendición creada y enviada a revisión.');
      navigation.goBack();
    } catch (e) {
      console.error('Error creando rendición', e);
      Alert.alert('Error', e?.message ?? 'No se pudo crear la rendición.');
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
          <ScrollView contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
            <View style={styles.container}>
              <Text h4 style={styles.title}>Nueva Rendición</Text>

              <Input
                placeholder="Nombre de la Rendición"
                onChangeText={setNombreRendicion}
                value={nombreRendicion}
                containerStyle={styles.inputContainer}
                returnKeyType="next"
                blurOnSubmit
              />

              <Input
                placeholder="Tipo de Gasto (ej: Gasolina, Colación)"
                onChangeText={setTipoGasto}
                value={tipoGasto}
                containerStyle={styles.inputContainer}
                returnKeyType="next"
                blurOnSubmit
              />

              <Input
                placeholder="Monto Total"
                onChangeText={setMontoTotal}
                value={montoTotal}
                keyboardType="numeric"
                containerStyle={styles.inputContainer}
                returnKeyType="next"
                blurOnSubmit
              />

              <View style={styles.block}>
                <Text style={styles.label}>Fecha del gasto</Text>
                <Button
                  title={`Seleccionar: ${fmtDate(fechaGasto)}`}
                  type="outline"
                  onPress={() => setShowDate(true)}
                  buttonStyle={styles.fullWidthButton}
                  containerStyle={{ width: '100%', marginTop: 6 }}
                />
              </View>
              {showDate && (
                <DateTimePicker
                  value={fechaGasto}
                  mode="date"
                  display="default"
                  onChange={onChangeDate}
                />
              )}

              <View style={styles.row}>
                <Text style={styles.label}>Documento:</Text>
                <Button
                  title={tipoDocumento === 'Boleta' ? 'Boleta ✓' : 'Boleta'}
                  type={tipoDocumento === 'Boleta' ? 'solid' : 'outline'}
                  onPress={() => setTipoDocumento('Boleta')}
                  buttonStyle={styles.toggleButton}
                />
                <Button
                  title={tipoDocumento === 'Factura' ? 'Factura ✓' : 'Factura'}
                  type={tipoDocumento === 'Factura' ? 'solid' : 'outline'}
                  onPress={() => setTipoDocumento('Factura')}
                  buttonStyle={styles.toggleButton}
                />
              </View>

              <Input
                placeholder="Descripción / Observación"
                onChangeText={setDescripcion}
                value={descripcion}
                multiline
                numberOfLines={3}
                containerStyle={styles.inputContainer}
                blurOnSubmit
              />

              <View style={styles.imageButtonsContainer}>
                <Button
                  title="Seleccionar imagen"
                  icon={{ name: 'image', color: 'white' }}
                  buttonStyle={styles.imageButton}
                  containerStyle={{ width: '100%', marginBottom: 10 }}
                  onPress={pickImage}
                  disabled={submitting}
                />
                <Button
                  title="Tomar foto"
                  type="outline"
                  icon={{ name: 'camera', color: '#0A84FF' }}
                  buttonStyle={styles.imageButton}
                  containerStyle={{ width: '100%' }}
                  onPress={takePhoto}
                  disabled={submitting}
                />
              </View>

              {image && <Image source={{ uri: image }} style={styles.imagePreview} />}

              <Button
                title={submitting ? 'Creando...' : 'Crear Rendición'}
                buttonStyle={styles.createButton}
                onPress={handleCreateRendicion}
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
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    marginBottom: 20,
    textAlign: 'center',
    color: '#333',
  },
  inputContainer: {
    marginBottom: 12,
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  label: {
    color: '#333',
    fontSize: 16,
  },
  block: {
    marginBottom: 12,
    width: '100%',
  },
  fullWidthButton: {
    paddingVertical: 10,
  },
  imageButtonsContainer: {
    flexDirection: 'column',
    width: '100%',
    marginTop: 10,
    marginBottom: 10,
  },
  imageButton: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 12,
  },
  toggleButton: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  imagePreview: {
    width: 220,
    height: 220,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 10,
    borderRadius: 10,
  },
  createButton: {
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 10,
  },
});

export default CreateRendicionScreen;
