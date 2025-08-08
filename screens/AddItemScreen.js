// screens/AddItemScreen.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  Alert,
  FlatList,
  TouchableOpacity,
  Image,
  Modal,
  Platform,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';

const STORAGE_KEY = 'closetItems';

// Small helper so web uses localStorage and native uses AsyncStorage
const storage = {
  getItem: async (k) =>
    Platform.OS === 'web' ? localStorage.getItem(k) : AsyncStorage.getItem(k),
  setItem: async (k, v) =>
    Platform.OS === 'web' ? localStorage.setItem(k, v) : AsyncStorage.setItem(k, v),
  removeItem: async (k) =>
    Platform.OS === 'web' ? localStorage.removeItem(k) : AsyncStorage.removeItem(k),
};

const CATEGORIES = [
  'Dress',
  'Button Up',
  'T-Shirt',
  'Crop-Top',
  'Dress Pants',
  'Khaki Shorts',
  'Basketball Shorts',
  'Skirts',
  'Hoodies',
  'Sweats',
];

export default function AddItemScreen() {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [imageUri, setImageUri] = useState(null);
  const [items, setItems] = useState([]);
  const [activeFilter, setActiveFilter] = useState('All');

  // category modal
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [tempCategory, setTempCategory] = useState('');

  useEffect(() => {
    loadItems();
  }, []);

  const loadItems = async () => {
    try {
      const stored = await storage.getItem(STORAGE_KEY);
      if (stored) setItems(JSON.parse(stored));
    } catch (e) {
      console.error('Failed to load items:', e);
    }
  };

  const saveItems = async (newItems) => {
    try {
      await storage.setItem(STORAGE_KEY, JSON.stringify(newItems));
    } catch (e) {
      console.error('Failed to save items:', e);
    }
  };

  const pickImage = async () => {
    // Web: use an <input type="file">
    if (Platform.OS === 'web') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = () => {
        const file = input.files?.[0];
        if (file) setImageUri(URL.createObjectURL(file));
      };
      input.click();
      return;
    }

    // Native
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission required', 'Enable photo library access to pick an image.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 5],
      quality: 1,
    });

    if (!result.canceled && result.assets.length > 0) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    if (!name.trim() || !category.trim()) {
      Alert.alert('Please fill in both fields.');
      return;
    }
    if (!imageUri) {
      Alert.alert('Add a photo', 'Please pick an image for this item.');
      return;
    }

    const newItem = {
      id: Date.now().toString(),
      name: name.trim(),
      category: category.trim(),
      imageUri,
    };

    const updated = [...items, newItem];
    setItems(updated);
    await saveItems(updated);

    // reset
    setName('');
    setCategory('');
    setImageUri(null);
  };

  const deleteItem = async (id) => {
    const updated = items.filter((it) => it.id !== id);
    setItems(updated);
    await saveItems(updated);
  };

  const confirmDelete = (id, itemName) => {
    Alert.alert('Delete item', `Remove "${itemName}" from your closet?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteItem(id) },
    ]);
  };

  const editItemPhoto = async (id) => {
    // Web path
    if (Platform.OS === 'web') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return;
        const newUri = URL.createObjectURL(file);
        const updated = items.map((it) => (it.id === id ? { ...it, imageUri: newUri } : it));
        setItems(updated);
        await saveItems(updated);
      };
      input.click();
      return;
    }

    // Native path
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission required', 'Enable photo library access to pick an image.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 5],
      quality: 1,
    });

    if (!result.canceled && result.assets.length > 0) {
      const newUri = result.assets[0].uri;
      const updated = items.map((it) => (it.id === id ? { ...it, imageUri: newUri } : it));
      setItems(updated);
      await saveItems(updated);
    }
  };

  const renderCard = ({ item }) => (
    <View style={styles.card}>
      {item.imageUri ? (
        <Image source={{ uri: item.imageUri }} style={styles.cardImage} />
      ) : (
        <View style={[styles.cardImage, styles.placeholder]}>
          <Text style={{ color: '#666' }}>No Image</Text>
        </View>
      )}

      <Text numberOfLines={1} style={styles.cardName}>
        {item.name}
      </Text>
      <Text numberOfLines={1} style={styles.cardCategory}>
        {item.category}
      </Text>

      <View style={{ flexDirection: 'column', gap: 6, marginTop: 6, alignItems: 'center' }}>
        <TouchableOpacity onPress={() => editItemPhoto(item.id)} style={[styles.editBtn, { alignSelf: 'flex-start' }]}>
          <Text style={styles.editText}>Edit Photo</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => confirmDelete(item.id, item.name)} style={styles.deleteBtn}>
          <Text style={styles.deleteText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Form */}
      <Text style={styles.label}>Clothing Name</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Blue Hoodie"
        placeholderTextColor="#888"
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.label}>Category</Text>
      {/* Compact field that opens modal */}
      <TouchableOpacity
        onPress={() => {
          setTempCategory(category || '');
          setCategoryModalVisible(true);
        }}
        style={styles.categoryField}
        activeOpacity={0.7}
      >
        <Text style={category ? styles.categoryValue : styles.categoryPlaceholder}>
          {category || 'Select a category...'}
        </Text>
      </TouchableOpacity>

      {/* Modal with the native picker */}
      <Modal
        visible={categoryModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCategoryModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choose Category</Text>
              <View style={styles.modalButtons}>
                <TouchableOpacity onPress={() => setCategoryModalVisible(false)}>
                  <Text style={styles.modalCancel}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setCategory(tempCategory);
                    setCategoryModalVisible(false);
                  }}
                >
                  <Text style={styles.modalDone}>Done</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.modalPickerContainer}>
              <Picker selectedValue={tempCategory} onValueChange={(val) => setTempCategory(val)}>
                <Picker.Item label="Select a category..." value="" />
                {CATEGORIES.map((c) => (
                  <Picker.Item key={c} label={c} value={c} />
                ))}
              </Picker>
            </View>
          </View>
        </View>
      </Modal>

      <View style={styles.row}>
        <TouchableOpacity onPress={pickImage} style={styles.imagePickerBtn}>
          <Text style={styles.imagePickerText}>{imageUri ? 'Change Photo' : 'Pick Photo'}</Text>
        </TouchableOpacity>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.preview} />
        ) : (
          <View style={[styles.preview, styles.placeholder]}>
            <Text style={{ color: '#666' }}>Preview</Text>
          </View>
        )}
      </View>

      <Button title="Add Item" onPress={handleSubmit} />

      {/* Virtual Closet */}
      <Text style={styles.listTitle}>Virtual Closet</Text>

      {/* Filter chips */}
      <View style={styles.filterRow}>
        {['All', ...CATEGORIES].map((c) => {
          const isActive = activeFilter === c;
          return (
            <TouchableOpacity
              key={c}
              onPress={() => setActiveFilter(c)}
              style={[styles.chip, isActive && styles.chipActive]}
            >
              <Text style={[styles.chipText, isActive && styles.chipTextActive]}>{c}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={activeFilter === 'All' ? items : items.filter((it) => it.category === activeFilter)}
        keyExtractor={(item) => item.id}
        renderItem={renderCard}
        horizontal
        showsHorizontalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
        contentContainerStyle={{ paddingVertical: 12, paddingHorizontal: 8 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, marginTop: 40 },
  label: { marginBottom: 6, fontWeight: 'bold' },
  input: {
    borderWidth: 1,
    borderColor: '#aaa',
    padding: 10,
    marginBottom: 16,
    borderRadius: 6,
    color: '#000',
    backgroundColor: '#fff',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  imagePickerBtn: {
    backgroundColor: '#0af',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 6,
  },
  imagePickerText: { color: '#fff', fontWeight: '700' },
  preview: { width: 70, height: 88, borderRadius: 6, borderWidth: 1, borderColor: '#ddd' },
  placeholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#f5f5f5' },

  listTitle: { marginTop: 18, marginBottom: 8, fontWeight: 'bold', fontSize: 16 },
  empty: { textAlign: 'center', color: '#666', paddingVertical: 16 },

  card: {
    width: 120,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e6e6e6',
    backgroundColor: '#fff',
    padding: 8,
  },
  cardImage: { width: '100%', height: 120, borderRadius: 8, marginBottom: 8, backgroundColor: '#eee' },
  cardName: { fontWeight: '600' },
  cardCategory: { color: '#666', marginBottom: 6 },

  deleteBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#e11',
    backgroundColor: '#fee',
  },
  deleteText: { color: '#b00', fontWeight: '700', fontSize: 12 },

  editBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#0a7',
    backgroundColor: '#eafff6',
  },
  editText: { color: '#086', fontWeight: '700', fontSize: 12 },

  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  chip: {
    borderWidth: 1,
    borderColor: '#ccc',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 16,
    backgroundColor: '#fff',
  },
  chipActive: { borderColor: '#0af', backgroundColor: '#eaf4ff' },
  chipText: { color: '#444', fontWeight: '600' },
  chipTextActive: { color: '#0a5' },

  // Category field + modal
  categoryField: {
    borderWidth: 1,
    borderColor: '#aaa',
    borderRadius: 6,
    padding: 10,
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  categoryValue: { color: '#000' },
  categoryPlaceholder: { color: '#888' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#aaa', // tweak to taste
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 24,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#eee',
  },
  modalTitle: { fontSize: 16, fontWeight: '600' },
  modalButtons: { flexDirection: 'row', gap: 16 },
  modalCancel: { color: '#666', fontWeight: '600' },
  modalDone: { color: '#0a7', fontWeight: '700' },
  modalPickerContainer: {
    maxHeight: 300,
    backgroundColor: '#fff',
  },
});
//small change