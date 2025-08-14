import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';
import { Text, Button, ListItem, Icon, Overlay, Input } from 'react-native-elements';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../hooks/AuthContext';
import { db } from '../config/firebase';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
  deleteDoc,
} from 'firebase/firestore';
import * as Haptics from 'expo-haptics';
import { showToast } from '../utils/toast';
import { deleteFileFromUrl } from '../utils/storage';
import { storage } from '../config/firebase';

const HomeScreen = ({ navigation }) => {
  const { user, role } = useAuth();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  // Rechazo con observación
  const [rejectVisible, setRejectVisible] = useState(false);
  const [rejectId, setRejectId] = useState(null);
  const [rejectObs, setRejectObs] = useState('');

  const q = useMemo(() => {
    if (!user) return null;

    const base = collection(db, 'rendiciones');

    if (role === 'empleado') {
      return query(base, where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
    }
    if (role === 'jefe') {
      // TODO: filtrar por equipo del jefe cuando exista modelado de equipo
      return query(base, where('estado', '==', 'En revisión'), orderBy('createdAt', 'desc'));
    }
    if (role === 'contabilidad') {
      return query(base, where('estado', '==', 'Autorizado'), orderBy('createdAt', 'desc'));
    }
    // Fallback
    return query(base, orderBy('createdAt', 'desc'));
  }, [user, role]);

  useEffect(() => {
    if (!q) {
      setItems([]);
      setLoading(false);
      return;
    }
    const unsub = onSnapshot(
      q,
      (snap) => {
        const data = [];
        snap.forEach((d) => data.push({ id: d.id, ...d.data() }));
        setItems(data);
        setLoading(false);
      },
      (err) => {
        console.error('onSnapshot error', err);
        setLoading(false);
      }
    );
    return unsub;
  }, [q]);

  const approve = async (id) => {
    try {
      await updateDoc(doc(db, 'rendiciones', id), { estado: 'Autorizado' });
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      showToast('success', 'Aprobado', 'La rendición fue aprobada.');
    } catch (e) {
      console.error(e);
      showToast('danger', 'Error', 'No se pudo aprobar.');
    }
  };

  const handleDelete = (item) => {
    Alert.alert(
      'Confirmar eliminación',
      '¿Estás seguro de que quieres eliminar esta rendición?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              // Borrar imágenes de Storage
              if (item.urlBoleta) await deleteFileFromUrl(storage, item.urlBoleta);
              if (item.urlFactura) await deleteFileFromUrl(storage, item.urlFactura);
              if (item.urlVoucher) await deleteFileFromUrl(storage, item.urlVoucher);

              // Borrar documento de Firestore
              await deleteDoc(doc(db, 'rendiciones', item.id));

              showToast('success', 'Eliminado', 'La rendición ha sido eliminada.');
            } catch (error) {
              console.error('Error eliminando rendicion', error);
              showToast('danger', 'Error', 'No se pudo eliminar la rendición.');
            }
          },
        },
      ]
    );
  };

  const markPaid = async (id) => {
    try {
      await updateDoc(doc(db, 'rendiciones', id), { estado: 'Pagado' });
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      showToast('success', 'Pagado', 'La rendición fue marcada como pagada.');
    } catch (e) {
      console.error(e);
      showToast('danger', 'Error', 'No se pudo marcar como pagada.');
    }
  };

  const openReject = (id) => {
    setRejectId(id);
    setRejectObs('');
    setRejectVisible(true);
  };

  const confirmReject = async () => {
    try {
      await updateDoc(doc(db, 'rendiciones', rejectId), {
        estado: 'Rechazado',
        observacion: rejectObs || '',
      });
      setRejectVisible(false);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      showToast('warning', 'Rechazado', 'La rendición fue rechazada.');
    } catch (e) {
      console.error(e);
      showToast('danger', 'Error', 'No se pudo rechazar.');
    }
  };

  const renderItem = ({ item }) => (
    <ListItem bottomDivider onPress={() => console.log('Detalle rendición', item.id)}>
      <Icon name="receipt" type="material" />
      <ListItem.Content>
        <ListItem.Title>
          {item.nombreRendicion || item.tipoGasto || 'Rendición'}
        </ListItem.Title>
        <ListItem.Subtitle>
          {`Estado: ${item.estado ?? '-'}  |  Monto: $${Number(item.montoTotal || 0).toFixed(2)}`}
        </ListItem.Subtitle>
      </ListItem.Content>

      {role === 'empleado' && (item.estado === 'En revisión' || item.estado === 'Rechazado') && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button
            title="Editar"
            type="outline"
            onPress={() => navigation.navigate('EditRendicion', { rendicionId: item.id })}
          />
          <Button
            title="Eliminar"
            type="outline"
            onPress={() => handleDelete(item)}
            buttonStyle={{ borderColor: '#dc3545' }}
            titleStyle={{ color: '#dc3545' }}
          />
        </View>
      )}

      {role === 'jefe' && item.estado === 'En revisión' && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button title="Aprobar" onPress={() => approve(item.id)} />
          <Button title="Rechazar" type="outline" onPress={() => openReject(item.id)} />
        </View>
      )}
      {role === 'contabilidad' && item.estado === 'Autorizado' && (
        <Button title="Pagado" type="outline" onPress={() => markPaid(item.id)} />
      )}

      <ListItem.Chevron />
    </ListItem>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f5f5f5' }}>
      <View style={styles.container}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator />
            <Text style={{ marginTop: 8 }}>Cargando rendiciones...</Text>
          </View>
        ) : (
          <>
            <FlatList
              data={items}
              keyExtractor={(item) => item.id}
              renderItem={renderItem}
              contentContainerStyle={{ paddingBottom: insets.bottom + 112, flexGrow: items.length ? 0 : 1 }}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No hay rendiciones para mostrar.</Text>
              }
            />
            {role === 'empleado' && (
              <View style={[styles.fab, { bottom: insets.bottom + 16 }]}>
                <TouchableOpacity
                  style={styles.fabCircle}
                  onPress={() => navigation.navigate('CreateRendicion')}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Crear nueva rendición"><Icon name="add" color="#fff" />
                </TouchableOpacity>
              </View>
            )}
            <Overlay isVisible={rejectVisible} onBackdropPress={() => setRejectVisible(false)}>
              <View style={{ width: 300 }}>
                <Text h4 style={{ marginBottom: 12 }}>Rechazar rendición</Text>
                <Input
                  placeholder="Motivo / observación (opcional)"
                  value={rejectObs}
                  onChangeText={setRejectObs}
                  multiline
                />
                <Button
                  title="Confirmar rechazo"
                  onPress={confirmReject}
                  buttonStyle={{ backgroundColor: '#dc3545' }}
                  containerStyle={{ marginTop: 8 }}
                />
              </View>
            </Overlay>
          </>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 10,
    backgroundColor: '#f5f5f5',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#666',
  },
  createButton: {
    backgroundColor: '#28a745',
    paddingVertical: 14,
    borderRadius: 12,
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

export default HomeScreen;
