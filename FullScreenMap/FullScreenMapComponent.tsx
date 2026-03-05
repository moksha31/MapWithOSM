import React from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { SafeAreaView } from 'react-native-safe-area-context';
import GlobalTextComponent from '../../components/GlobalTextComponent';
import ImagePath from '../../assets/images/ImagePath';
import Colors from '../../utils/Colors';
import { GlobalStyles } from '../../utils/GlobalStyles';
import { styles } from './FullScreenMap.style';

interface FullScreenMapComponentProps {
  webViewRef: React.RefObject<WebView | null>;
  location: {
    latitude: number;
    longitude: number;
  };
  isLoadingLocation: boolean;
  isMapReady: boolean;
  isImageReady: boolean;
  htmlContent: string;
  isLocationSelectable: boolean;
  handleWebViewMessage: (event: any) => void;
  getCurrentLocation: () => void;
  t: (key: string) => string;
}

const FullScreenMapComponent: React.FC<FullScreenMapComponentProps> = ({
  webViewRef,
  location,
  isLoadingLocation,
  isMapReady,
  isImageReady,
  htmlContent,
  isLocationSelectable,
  handleWebViewMessage,
  getCurrentLocation,
  t,
}) => {
  return (
    <SafeAreaView 
      style={{flex: 1, backgroundColor: Colors.white}} 
      edges={{ bottom: 'maximum' }}
    >
      <View style={styles.container}>
        <View style={GlobalStyles.vwHeaderBottomLine} />
        
        {/* Map Container */}
        <View style={styles.mapContainer}>
          {isImageReady && htmlContent ? (
            <WebView
              ref={webViewRef}
              source={{ html: htmlContent }}
              style={styles.webView}
              onMessage={handleWebViewMessage}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              startInLoadingState={false}
              scrollEnabled={true}
              showsHorizontalScrollIndicator={false}
              showsVerticalScrollIndicator={false}
              originWhitelist={['*']}
              mixedContentMode="always"
              allowFileAccess={true}
              allowUniversalAccessFromFileURLs={true}
            />
          ) : (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={Colors.redRibbon} />
            </View>
          )}

          {!isMapReady && isImageReady && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={Colors.redRibbon} />
            </View>
          )}
        </View>

        {/* Current Location Button */}
        {isLocationSelectable && (
          <View style={styles.rightControls}>
            <TouchableOpacity
              onPress={getCurrentLocation}
              disabled={isLoadingLocation}
              style={[
                styles.controlButton,
                isLoadingLocation && styles.controlButtonDisabled,
              ]}
            >
              {isLoadingLocation ? (
                <ActivityIndicator size="small" color={Colors.redRibbon} />
              ) : (
                <Image
                  source={ImagePath.currentLocationIcon}
                  style={styles.controlIcon}
                  resizeMode="contain"
                />
              )}
            </TouchableOpacity>
          </View>
        )}
      
        {/* Location Card */}
        <View style={styles.locationCard}>
          <View style={styles.locationInfo}>
            <Image
              source={ImagePath.currentAddressSignUpIcon}
              style={styles.locationIcon}
              resizeMode="contain"
            />
            <View style={styles.locationTextContainer}>
              <GlobalTextComponent style={styles.locationLabel}>
                {t('map.selectedLocation')}
              </GlobalTextComponent>
              <GlobalTextComponent style={styles.locationCoords}>
                {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
              </GlobalTextComponent>
            </View>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default FullScreenMapComponent;