import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, FlatList, SafeAreaView, ActivityIndicator } from 'react-native';
import { Text, Button, ListItem, Icon, Input } from 'react-native-elements';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  serverTimestamp,
  getDoc,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '../config/firebase';
import * as Haptics from 'expo-haptics';
import { showToast } from '../utils/toast';

const ROLES = ['empleado', 'jefe', 'contabilidad'];

const AdminUsersScreen = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleDrafts, setRoleDrafts] = useState({});
  const [search, setSearch] = useState('');

  useEffect(() => {
    const base = collection(db, 'users');
    // ordenar por email si existe, si no Firestore igual devuelve
    const q = query(base, orderBy('email'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const data = [];
        snap.forEach((d) => data.push({ id: d.id, ...d.data() }));
        setItems(data);
        setLoading(false);
      },
      (err) => {
        console.error('onSnapshot users error', err);
        setLoading(false);
      }
    );
    return unsub;
  }, []);

  const list = useMemo(() => {
    if (!search) return items;
    const s = search.toLowerCase();
    return items.filter((u) => {
      const email = String(u.email || '').toLowerCase();
      const nombre = String(u.nombreCompleto || '').toLowerCase();
      const rut = String(u.rut || '').toLowerCase();
      return email.includes(s) || nombre.includes(s) || rut.includes(s);
    });
  }, [items, search]);

  const setDraft = (id, role) => {
    setRoleDrafts((prev) => ({ ...prev, [id]: role }));
  };

  const saveRole = async (u) => {
    const role = roleDrafts[u.id] ?? u.rol ?? 'empleado';
    try {
      // Usar Cloud Function segura: assignRole({ targetUid, role })
      const assignRole = httpsCallable(functions, 'assignRole');
      await assignRole({ targetUid: u.id, role });
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      showToast('success', 'Rol actualizado', `${u.email} → ${role}`);
    } catch (e) {
      console.error(e);
      showToast('danger', 'Error', e?.message ?? 'No se pudo actualizar el rol.');
    }
  };

  const genCode = async (role) => {
    try {
      // Generar código único, evitando colisión simple
      let code;
      let exists = true;
      let attempts = 0;
      while (exists && attempts < 5) {
        code = `${role.toUpperCase().slice(0, 5)}-${Math.random()
          .toString(36)
          .slice(2, 6)
          .toUpperCase()}`;
        const ref = doc(db, 'roleCodes', code);
        const snap = await getDoc(ref);
        exists = snap.exists();
        if (!exists) {
          await setDoc(
            ref,
            { role, active: true, createdAt: serverTimestamp() },
            { merge: true }
          );
        }
        attempts++;
      }
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      showToast('info', 'Código generado', `${code} (${role})`);
    } catch (e) {
      console.error(e);
      showToast('danger', 'Error', 'No se pudo generar el código.');
    }
  };

  const renderItem = ({ item }) => {
    const current = roleDrafts[item.id] ?? item.rol ?? 'empleado';
    return (
      <ListItem containerStyle={styles.card} bottomDivider>
        <Icon name="person" />
        <ListItem.Content>
          <ListItem.Title style={styles.title}>
            {item.nombreCompleto || '(Sin nombre)'}
          </ListItem.Title>
          <ListItem.Subtitle style={styles.subtitle}>{item.email || '-'}</ListItem.Subtitle>
          <ListItem.Subtitle style={styles.muted}>
            RUT: {item.rut || '-'} · Área: {item.area || '-'}
          </ListItem.Subtitle>

          <View style={styles.roleRow}>
            {ROLES.map((r) => (
              <Button
                key={r}
                title={r === current ? `${r} ✓` : r}
                type={r === current ? 'solid' : 'outline'}
                onPress={() => setDraft(item.id, r)}
                buttonStyle={styles.roleBtn}
                containerStyle={styles.roleBtnContainer}
              />
            ))}
            <Button
              title="Guardar"
              onPress={() => saveRole(item)}
              buttonStyle={styles.saveBtn}
              containerStyle={styles.saveBtnContainer}
            />
          </View>
        </ListItem.Content>
      </ListItem>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text h3 style={styles.header}>Administración de usuarios</Text>

        <Input
          placeholder="Buscar por nombre, email o RUT"
          leftIcon={{ name: 'search' }}
          value={search}
          onChangeText={setSearch}
          containerStyle={styles.search}
        />

        <View style={styles.codesRow}>
          <Button
            title="Gen. código Jefe"
            type="outline"
            onPress={() => genCode('jefe')}
            buttonStyle={styles.codeBtn}
          />
          <Button
            title="Gen. código Contab."
            type="outline"
            onPress={() => genCode('contabilidad')}
            buttonStyle={styles.codeBtn}
          />
          <Button
            title="Gen. código Empl."
            type="outline"
            onPress={() => genCode('empleado')}
            buttonStyle={styles.codeBtn}
          />
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator />
            <Text style={{ marginTop: 8 }}>Cargando usuarios...</Text>
          </View>
        ) : (
          <FlatList
            data={list}
            keyExtractor={(i) => i.id}
            renderItem={renderItem}
            contentContainerStyle={{ paddingBottom: 24 }}
            ListEmptyComponent={<Text style={styles.empty}>No hay usuarios.</Text>}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F7F8FA',
  },
  container: {
    flex: 1,
    padding: 12,
  },
  header: {
    textAlign: 'center',
    marginBottom: 6,
  },
  search: {
    marginBottom: 8,
  },
  codesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  codeBtn: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    textAlign: 'center',
    color: '#6B7280',
    marginTop: 40,
  },
  card: {
    borderRadius: 12,
  },
  title: {
    fontWeight: '600',
  },
  subtitle: {
    marginTop: 2,
  },
  muted: {
    marginTop: 2,
    color: '#6B7280',
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    flexWrap: 'wrap',
  },
  roleBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  roleBtnContainer: {
    marginRight: 6,
    marginBottom: 6,
  },
  saveBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  saveBtnContainer: {
    marginLeft: 6,
    marginBottom: 6,
  },
});

export default AdminUsersScreen;