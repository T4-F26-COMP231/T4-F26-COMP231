//US12 - Assign Item Category (TSK01, TSK02)
//US15 - Tag Item Fit (TSK01)
//US14 - Tag an Item Pattern (TSK01)
//US13 - Tag Item Colour (TSK01, TSK02)
import { saveItem } from '../api/items';
import React, { useState } from 'react';
import {
  View,
  Alert,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  Pressable,
  StyleSheet,
  Image
} from 'react-native';
import Logo from '../../assets/MyComboLogo.png';
import { COLOURS, DEFAULT_COLOUR } from '../constants/colours';

// TODO: use the signed-in user once Microsoft Entra External ID sign-in is configured.
// User 1 is Alex Morgan in the API's sample data.
const CURRENT_USER_ID = 1;

const CATEGORIES = [
  'Top',
  'Bottom',
  'Footwear',
  'Accessory',
];

const PATTERNS = [
  'Solid',
  'Stripes',
  'Plaid',
  'Floral',
  'Polka Dots',
  'Checkered',
  'Chevron',
  'Animal Print',
];

const FITS = [
  'Slim',
  'Regular',
  'Loose',
];

function StaticField({ label, value, hint }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>

      <View style={styles.select}>
        <Text style={styles.selectText}>{value}</Text>
        <Text style={styles.arrow}>▾</Text>
      </View>

      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export default function ItemDetails() {
  const [category, setCategory] = useState('Top');
  const [showCategories, setShowCategories] = useState(false);
  const [colour, setColour] = useState(DEFAULT_COLOUR);
  const [showColours, setShowColours] = useState(false);
  const [pattern, setPattern] = useState('Solid');
  const [showPatterns, setShowPatterns] = useState(false);
  const [fit, setFit] = useState('Regular');
  const [showFits, setShowFits] = useState(false);

  const handleSave = async () => {
    const item = {
        userId: CURRENT_USER_ID,
        category: category,
        colour: colour,
        pattern: pattern,
        fit: fit,
    };

    const result = await saveItem(item);

    if (!result.success) {
        Alert.alert('Validation error', result.message);
        return;
    }

    Alert.alert('Success', result.message);

    // US13 (TSK02): the colour is stored with the item. Showing it on the item is waiting for the items system (wardrobe list and item details screens), which is not built yet.

    console.log('Category submitted:', result.data);
  };

  return (
    <View style={styles.container}>
      
      <View style={styles.header}>
        <Image source={Logo} style={styles.logoImg} />
        <Text style={styles.username}>Alex Morgan</Text>
      </View>

      
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Classify your item</Text>

        
        <View style={styles.photoPlaceholder}>
          <Text style={styles.photoText}>
            Accepted camera photo
          </Text>
        </View>

        {/* Item Category dropdown */}
        <View style={styles.field}>
          <Text style={styles.label}>Category</Text>

          <TouchableOpacity
            style={styles.select}
            onPress={() => setShowCategories(true)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Select category"
          >
            <Text style={styles.selectText}>{category}</Text>
            <Text style={styles.arrow}>▾</Text>
          </TouchableOpacity>

          <Text style={styles.hint}>
            Top / Bottom / Footwear / Accessory
          </Text>
        </View>

        {/* Item Colour dropdown */}
        <View style={styles.field}>
          <Text style={styles.label}>Colour</Text>

          <TouchableOpacity
            style={styles.select}
            onPress={() => setShowColours(true)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Select colour"
            testID="colour-select"
          >
            <Text style={styles.selectText}>{colour}</Text>
            <Text style={styles.arrow}>▾</Text>
          </TouchableOpacity>
        </View>

        {/* Item pattern dropdown */}
        <View style={styles.field}>
          <Text style={styles.label}>Pattern</Text>

          <TouchableOpacity
            style={styles.select}
            onPress={() => setShowPatterns(true)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Select pattern"
          >
            <Text style={styles.selectText}>{pattern}</Text>
            <Text style={styles.arrow}>▾</Text>
          </TouchableOpacity>

          <Text style={styles.hint}>
            e.g. Solid / Striped
          </Text>
        </View>

        {/* Item Fit dropdown */}
        <View style={styles.field}>
          <Text style={styles.label}>Fit</Text>

          <TouchableOpacity
            style={styles.select}
            onPress={() => setShowFits(true)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Select fit"
          >
            <Text style={styles.selectText}>{fit}</Text>
            <Text style={styles.arrow}>▾</Text>
          </TouchableOpacity>

          <Text style={styles.hint}>
            Slim / Regular / Loose
          </Text>
        </View>

        {/* Provisional static fields for other item attributes */}
        <StaticField
          label="Formality"
          value="Business casual"
          hint="Casual / Business casual / Formal"
        />

        {/* Provisional static fields for buttons */}
        <View style={styles.buttonContainer}>
            <TouchableOpacity
                style={styles.saveButton}
                activeOpacity={0.7}
                onPress={handleSave}
            >
                <Text style={styles.saveText}>
                Save item
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.cancelButton}
                activeOpacity={0.7}
            >
                <Text style={styles.cancelButtonText}>
                Cancel
                </Text>
            </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Item Category dropdown */}
      <Modal
        visible={showCategories}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCategories(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowCategories(false)}
          />

          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Select category
            </Text>

            {CATEGORIES.map((item) => (
              <TouchableOpacity
                key={item}
                style={styles.option}
                onPress={() => {
                  setCategory(item);
                  setShowCategories(false);
                }}
              >
                <Text style={styles.optionText}>
                  {item}
                </Text>

                {category === item && (
                  <Text style={styles.checkmark}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      {/* Item Colour dropdown */}
      <Modal
        visible={showColours}
        transparent
        animationType="fade"
        onRequestClose={() => setShowColours(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowColours(false)}
          />

          <ScrollView
            style={[
              styles.modalContent,
              {
                maxHeight: 360,
                flexGrow: 0,
              },
            ]}
            contentContainerStyle={{ paddingBottom: 28 }}
            showsVerticalScrollIndicator
          >
            <Text style={styles.modalTitle}>
              Select colour
            </Text>

            {COLOURS.map((item) => (
              <TouchableOpacity
                key={item}
                style={styles.option}
                onPress={() => {
                  setColour(item);
                  setShowColours(false);
                }}
                testID={`colour-option-${item}`}
              >
                <Text style={styles.optionText}>
                  {item}
                </Text>

                {colour === item && (
                  <Text style={styles.checkmark}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>

      {/* Item Pattern dropdown */}
      <Modal
        visible={showPatterns}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPatterns(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowPatterns(false)}
          />

          <ScrollView 
            style={[
              styles.modalContent,
              {
                maxHeight: 360,
                flexGrow: 0,
              },
            ]}
            contentContainerStyle={[
              styles.modalContentContainer,
              { paddingBottom: 28 },
            ]}
            showsVerticalScrollIndicator
          >
            <Text style={styles.modalTitle}>
              Select pattern
            </Text>

            {PATTERNS.map((item) => (
              <TouchableOpacity
                key={item}
                style={styles.option}
                onPress={() => {
                  setPattern(item);
                  setShowPatterns(false);
                }}
              >
                <Text style={styles.optionText}>
                  {item}
                </Text>

                {pattern === item && (
                  <Text style={styles.checkmark}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>

      {/* Item Fit dropdown */}
      <Modal
        visible={showFits}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFits(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowFits(false)}
          />

          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Select fit
            </Text>

            {FITS.map((item) => (
              <TouchableOpacity
                key={item}
                style={styles.option}
                onPress={() => {
                  setFit(item);
                  setShowFits(false);
                }}
              >
                <Text style={styles.optionText}>
                  {item}
                </Text>

                {fit === item && (
                  <Text style={styles.checkmark}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>
      
    </View>
  );
}

const styles = StyleSheet.create({
  logoImg: {
    height: 70,
    width: 70
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    height: 65,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#DDDDDD',
  },
  brand: {
    fontSize: 20,
    fontWeight: '700',
    color: '#222222',
  },
  username: {
    fontSize: 12,
    color: '#333333',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 30,
  },
  title: {
    fontSize: 15,
    color: '#555555',
    marginBottom: 12,
  },
  photoPlaceholder: {
    height: 105,
    backgroundColor: '#E8E8E8',
    borderWidth: 1,
    borderColor: '#CCCCCC',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  photoText: {
    fontSize: 12,
    color: '#888888',
  },
  field: {
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 5,
  },
  select: {
    height: 43,
    borderWidth: 1,
    borderColor: '#CCCCCC',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectText: {
    fontSize: 14,
    color: '#333333',
  },
  arrow: {
    fontSize: 15,
    color: '#333333',
  },
  hint: {
    fontSize: 11,
    color: '#888888',
    marginTop: 5,
  },
  buttonContainer: {
  flexDirection: 'row',
  gap: 12,
  marginTop: 15,
  },
  cancelButton: {
  flex: 1,
  height: 48,
  backgroundColor: '#FFFFFF',
  borderWidth: 1,
  borderColor: '#222222',
  borderRadius: 4,
  alignItems: 'center',
  justifyContent: 'center',
  },
  cancelButtonText: {
  color: '#222222',
  fontSize: 14,
  fontWeight: '600',
  },
  saveButton: {
  flex: 1,
  height: 48,
  backgroundColor: '#222222',
  borderRadius: 4,
  alignItems: 'center',
  justifyContent: 'center',
  },
  saveText: {
  color: '#FFFFFF',
  fontSize: 14,
  fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 20,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 12,
    color: '#222222',
  },
  option: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  optionText: {
    fontSize: 15,
    color: '#333333',
  },
  checkmark: {
    fontSize: 17,
    color: '#222222',
    fontWeight: '700',
  },
});
