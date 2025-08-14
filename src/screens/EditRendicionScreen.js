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
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { uploadUri } from '../utils/storage';
import { deleteFileFromUrl } from '../utils/storage';

const EditRendicionScreen = ({ navigation, route }) => {
  const { rendicionId } = route.params;

  const [nombreRendicion, setNombreRendicion] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [montoTotal, setMontoTotal] = useState('');
  const [tipoGasto, setTipoGasto] = useState('');
  const [tipoDocumento, setTipoDocumento] = useState('Boleta');
  const [fechaGasto, setFechaGasto] = useState(new Date());
  const [showDate, setShowDate] = useState(false);
  const [image, setImage] = useState(null);
  const [currentImageUrl, setCurrentImageUrl] = useState(null);
  const [hasCameraPermission, setHasCameraPermission] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const cameraStatus = await Camera.requestCameraPermissionsAsync();
      setHasCameraPermission(cameraStatus.status === 'granted');
      const imagePickerStatus = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (imagePickerStatus.status !== 'granted') {
        Alert.alert('Permisos requeridos', 'Se necesita acceso a la galería de imágenes.');
      }
    })();

    const fetchRendicion = async () => {
      try {
        const docRef = doc(db, 'rendiciones', rendicionId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setNombreRendicion(data.nombreRendicion || '');
          setDescripcion(data.observacion || '');
          setMontoTotal(String(data.montoTotal || ''));
          setTipoGasto(data.tipoGasto || '');
          setTipoDocumento(data.tipoDocumento || 'Boleta');
          setFechaGasto(data.fechaGasto.toDate());
          const imageUrl = data.urlBoleta || data.urlFactura;
          setImage(imageUrl);
          setCurrentImageUrl(imageUrl);
        } else {
          Alert.alert('Error', 'No se encontró la rendición.');
          navigation.goBack();
        }
      } catch (error) {
        console.error('Error fetching rendicion:', error);
        Alert.alert('Error', 'No se pudo cargar la rendición.');
        navigation.goBack();
      } finally {
        setLoading(false);
      }
    };

    fetchRendicion();
  }, [rendicionId]);

  const onChangeDate = (_, selectedDate) => {
    const currentDate = selectedDate || fechaGasto;
    setShowDate(Platform.OS === 'ios');
    setFechaGasto(currentDate);
  };

  const pickImage = async () => {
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
    if (!hasCameraPermission) {
      Alert.alert('Permiso de Cámara', 'Se necesita permiso para acceder a la cámara.');
      return;
    }
    let result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const handleUpdateRendicion = async () => {
    if (!nombreRendicion || !descripcion || !tipoGasto || !montoTotal) {
      Alert.alert('Error', 'Por favor, completa todos los campos requeridos.');
      return;
    }
    setSubmitting(true);
    try {
      const uid = auth?.currentUser?.uid || 'anon';
      let newImageUrl = currentImageUrl;

      // Si la imagen ha cambiado, subir la nueva y borrar la anterior
      if (image && image !== currentImageUrl) {
        // Borrar imagen anterior si existía
        if (currentImageUrl) {
          await deleteFileFromUrl(storage, currentImageUrl);
        }
        // Subir nueva imagen
        const path = `rendiciones/${uid}/${Date.now()}/${tipoDocumento.toLowerCase()}.jpg`;
        newImageUrl = await uploadUri(storage, image, path);
      }

      const docRef = doc(db, 'rendiciones', rendicionId);
      await updateDoc(docRef, {
        nombreRendicion,
        observacion: descripcion,
        montoTotal: parseFloat(montoTotal) || 0,
        tipoGasto,
        tipoDocumento,
        fechaGasto,
        urlBoleta: tipoDocumento === 'Boleta' ? newImageUrl : null,
        urlFactura: tipoDocumento === 'Factura' ? newImageUrl : null,
        // Opcional: resetear el estado si la edición lo requiere
        // estado: 'En revisión',
        updatedAt: serverTimestamp(),
      });

      Alert.alert('Éxito', 'Rendición actualizada correctamente.');
      navigation.goBack();
    } catch (e) {
      console.error('Error actualizando rendición', e);
      Alert.alert('Error', e?.message ?? 'No se pudo actualizar la rendición.');
    } finally {
      setSubmitting(false);
    }
  };

    const fmtDate = (d) => {
    try {
      return d.toLocaleDateString();
    } catch {
      return '';
    }
  };

  if (loading) {
    return <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}><Text>Cargando...</Text></View>
  }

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
              <Text h4 style={styles.title}>Editar Rendición</Text>

              <Input
                placeholder="Nombre de la Rendición"
                onChangeText={setNombreRendicion}
                value={nombreRendicion}
                containerStyle={styles.inputContainer}
              />
              <Input
                placeholder="Tipo de Gasto"
                onChangeText={setTipoGasto}
                value={tipoGasto}
                containerStyle={styles.inputContainer}
              />
              <Input
                placeholder="Monto Total"
                onChangeText={setMontoTotal}
                value={montoTotal}
                keyboardType="numeric"
                containerStyle={styles.inputContainer}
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
                  title="Boleta"
                  type={tipoDocumento === 'Boleta' ? 'solid' : 'outline'}
                  onPress={() => setTipoDocumento('Boleta')}
                  buttonStyle={styles.toggleButton}
                />
                <Button
                  title="Factura"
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
              />
              <View style={styles.imageButtonsContainer}>
                <Button
                  title="Seleccionar nueva imagen"
                  icon={{ name: 'image', color: 'white' }}
                  onPress={pickImage}
                  disabled={submitting}
                />
                <Button
                  title="Tomar nueva foto"
                  type="outline"
                  icon={{ name: 'camera' }}
                  onPress={takePhoto}
                  disabled={submitting}
                  containerStyle={{marginTop: 10}}
                />
              </View>
              {image && <Image source={{ uri: image }} style={styles.imagePreview} />}
              <Button
                title={submitting ? 'Guardando...' : 'Guardar Cambios'}
                buttonStyle={styles.createButton}
                onPress={handleUpdateRendicion}
                disabled={submitting || loading}
                containerStyle={{marginTop: 20}}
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
  },
  inputContainer: {
    marginBottom: 15,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  label: {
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
    marginVertical: 20,
  },
  toggleButton: {
    paddingHorizontal: 20,
  },
  imagePreview: {
    width: '100%',
    height: 200,
    marginTop: 10,
    marginBottom: 20,
    borderRadius: 6,
  },
  createButton: {
    paddingVertical: 15,
  },
});

export default EditRendicionScreen;
