// screens/AddItemScreen.js
import RNPickerSelect from 'react-native-picker-select';
import React, { useState, useEffect } from 'react';
import { Picker } from '@react-native-picker/picker';
import { Modal } from 'react-native';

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
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';

const STORAGE_KEY = 'closetItems';

export default function AddItemScreen() {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [imageUri, setImageUri] = useState(null);
  const [items, setItems] = useState([]);
  const [activeFilter, setActiveFilter] = useState('All');
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
const [tempCategory, setTempCategory] = useState(''); // holds selection inside modal



  useEffect(() => {
    loadItems();
  }, []);

  const loadItems = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) setItems(JSON.parse(stored));
    } catch (e) {
      console.error('Failed to load items:', e);
    }
  };

  const saveItems = async (newItems) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newItems));
    } catch (e) {
      console.error('Failed to save items:', e);
    }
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

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission required', 'Enable photo library access to pick an image.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 5], // nice portrait-ish crop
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

    // reset form
    setName('');
    setCategory('');
    setImageUri(null);
  };

  const deleteItem = async (id) => {
    const updated = items.filter((it) => it.id !== id);
    setItems(updated);
    await saveItems(updated);
  };

  const confirmDelete = (id, name) => {
    Alert.alert(
      'Delete item',
      `Remove "${name}" from your closet?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteItem(id) },
      ]
    );
  };
  const editItemPhoto = async (id) => {
  // ask permission
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert('Permission required', 'Enable photo library access to pick an image.');
    return;
  }

  // pick a new image
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    aspect: [4, 5],
    quality: 1,
  });

  if (!result.canceled && result.assets.length > 0) {
    const newUri = result.assets[0].uri;
    // update that one item
    const updated = items.map((it) =>
      it.id === id ? { ...it, imageUri: newUri } : it
    );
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

    <Text numberOfLines={1} style={styles.cardName}>{item.name}</Text>
    <Text numberOfLines={1} style={styles.cardCategory}>{item.category}</Text>

    {/* Stack buttons vertically */}
   <View style={{ flexDirection: 'column', gap: 6, marginTop: 6, alignItems: 'center' }}>
  <TouchableOpacity
    onPress={() => editItemPhoto(item.id)}
    style={[styles.editBtn, { alignSelf: 'flex-start' }]}  // ✅ shift left
  >
    <Text style={styles.editText}>Edit Photo</Text>
  </TouchableOpacity>

  <TouchableOpacity
    onPress={() => confirmDelete(item.id, item.name)}
    style={styles.deleteBtn}
  >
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
  placeholderTextColor="#888"   // optional: makes placeholder gray
  value={name}
  onChangeText={setName}
/>





<Text style={styles.label}>Category</Text>

{/* Compact “field” that opens the modal */}
<TouchableOpacity
  onPress={() => {
    setTempCategory(category || ''); // start with current value
    setCategoryModalVisible(true);
  }}
  style={styles.categoryField}
  activeOpacity={0.7}
>
  <Text style={category ? styles.categoryValue : styles.categoryPlaceholder}>
    {category || 'Select a category...'}
  </Text>
</TouchableOpacity>

{/* Modal with full-height picker */}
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
        <Picker
          selectedValue={tempCategory}
          onValueChange={(val) => setTempCategory(val)}
        >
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

      {/* Virtual Closet: horizontal scroller */}
<Text style={styles.listTitle}>Virtual Closet</Text>

{/* Step 2: filter chip bar */}
<View style={[styles.filterRow]} pointerEvents="box-none">
  {['All', ...CATEGORIES].map((c) => {
    const isActive = activeFilter === c;
    return (
      <TouchableOpacity
        key={c}
        onPress={() => setActiveFilter(c)}
        style={[styles.chip, isActive && styles.chipActive]}
      >
        <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
          {c}
        </Text>
      </TouchableOpacity>
    );
  })}
</View>


<FlatList
  data={activeFilter === 'All' ? items : items.filter((it) => it.category === activeFilter)}
  keyExtractor={(item) => item.id}
  renderItem={renderCard}
  horizontal                     // ← makes it scroll sideways
  showsHorizontalScrollIndicator={false}
  ItemSeparatorComponent={() => <View style={{ width: 12 }} />}  // spacing between cards
  contentContainerStyle={{ paddingVertical: 12, paddingHorizontal: 8 }} // comfy inset
  // snapToInterval={140} // (optional) snap per card if you want
  // decelerationRate="fast" // (optional) nicer snapping feel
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
  
  deleteText: { 
  color: '#b00', 
  fontWeight: '700',
  fontSize: 12
},
deleteBtn: {
  alignSelf: 'flex-start',
  paddingVertical: 4,     // match editBtn height
  paddingHorizontal: 8,   // match editBtn width
  borderRadius: 4,        // match editBtn shape
  borderWidth: 1,
  borderColor: '#e11',
  backgroundColor: '#fee',
},


  editBtn: {
  paddingVertical: 4,       // smaller height
  paddingHorizontal: 8,     // smaller width
  borderRadius: 4,          // less rounded
  borderWidth: 1,
  borderColor: '#0a7',
  backgroundColor: '#eafff6',
},
editText: { 
  color: '#086', 
  fontWeight: '700', 
  fontSize: 12              // smaller text
},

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
chipActive: {
  borderColor: '#0af',
  backgroundColor: '#eaf4ff',
},
chipText: { color: '#444', fontWeight: '600' },
chipTextActive: { color: '#0a5' ? '#0a5' : '#0af' }, // simple highlight; tweak if you like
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
  backgroundColor: '#aaa',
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
  // let the native picker be tall and comfy
  maxHeight: 300, // feels good on small screens; remove if you want full height
},


});
