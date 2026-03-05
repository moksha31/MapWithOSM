import React, { useRef, useState, useEffect } from 'react';
import { Image } from 'react-native';
import { WebView } from 'react-native-webview';
import Geolocation from '@react-native-community/geolocation';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import RNFS from 'react-native-fs';
import { getMembershipColor } from '../../utils/MembershipColors';
import { RootStackParamList } from '../../navigation/rootstack.type';
import ImagePath from '../../assets/images/ImagePath';
import FullScreenMapComponent from './FullScreenMapComponent';
import GlobalTextComponent from '../../components/GlobalTextComponent';
import { TouchableOpacity } from 'react-native';
import Colors from '../../utils/Colors';
import { styles } from './FullScreenMap.style';
import { AppConfig } from '../../constants/config';

type Props = NativeStackScreenProps<RootStackParamList, 'FullScreenMap'>;

const FullScreenMapContainer = ({ navigation, route }: Props) => {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  
  const { 
    initialLocation, 
    profileImage = '', 
    membershipId = '', 
    onConfirm,
    placeholderImage = ImagePath.addPhotoIcon,
    isLocationSelectable = false,
  } = route.params;
  const mapServerUrl = AppConfig.MAP_SERVER_URL;

  const webViewRef = useRef<WebView>(null);
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [isMapReady, setIsMapReady] = useState(false);
  const [base64Image, setBase64Image] = useState<string>('');
  const [isImageReady, setIsImageReady] = useState(false);
  const [htmlContent, setHtmlContent] = useState('');

  const getMapHTML = () => {
    const currentLat = location?.latitude ?? 0;
    const currentLng = location?.longitude ?? 0;
    const markerColor = getMembershipColor(membershipId);

    const markerHTML = base64Image
      ? `
         <div style="width: 43px; height: 55px; position: relative; display: flex;">
          <div style="position: absolute; bottom: -4px; left: 50%; transform: translateX(-50%); width: 26; height: 20; z-index: -1;">
          <svg xmlns="http://www.w3.org/2000/svg" width="26" height="20" viewBox="0 0 26 20" fill="none">
<path d="M15.1142 15.9617C13.8166 17.5833 11.35 17.5833 10.0524 15.9617L2.01319 5.91492C0.314932 3.7926 1.82596 0.648315 4.54411 0.648315H20.6225C23.3407 0.648315 24.8517 3.7926 23.1534 5.91492L15.1142 15.9617Z" fill="${markerColor}"/>
</svg>
          </div>
          <div style="width: 43px; height: 43px; border-radius: 50%; background: ${markerColor}; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(0,0,0,0.3);">
            <img src="${base64Image}" style="width: 37px; height: 37px; border-radius: 50%; object-fit: cover; border: 1px solid white;" onerror="this.style.display='none'" />
          </div>
        </div>
      `
      : `
        <svg width="50" height="75" viewBox="0 0 50 75" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M25 75C25 75 50 43.75 25 12.5C25 12.5 0 43.75 25 75Z" fill="${markerColor}"/>
          <circle cx="25" cy="25" r="12.5" fill="white"/>
        </svg>
      `;

  return `
<!DOCTYPE html>
<html>
<head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        html, body { height: 100%; width: 100%; overflow: hidden; }
        #map { 
          height: 100%; 
          width: 100%; 
          ${!isLocationSelectable ? 'cursor: default !important;' : ''}
        }
        .leaflet-container { background: #f0f0f0; }
        .leaflet-control-zoom { display: none; }
    </style>
</head>
<body>
    <div id="map"></div>
    <script>
        var map = L.map('map', { zoomControl: false, attributionControl: false })
          .setView([${currentLat}, ${currentLng}], 8);

        L.tileLayer('${mapServerUrl}/styles/basic-preview/{z}/{x}/{y}.png', {
            maxZoom: 19, minZoom: 1,
        }).addTo(map);

        var markerIcon = L.divIcon({
            className: 'custom-marker',
            html: \`${markerHTML}\`,
            iconSize: [70, 85],
            iconAnchor: [21.5, 55],
            popupAnchor: [0, -85]
        });

        var marker = L.marker([${currentLat}, ${currentLng}], {
            icon: markerIcon, draggable: false
        }).addTo(map);

        var currentZoom = 8;

        ${isLocationSelectable ? `
        map.on('click', function(e) {
            marker.setLatLng([e.latlng.lat, e.latlng.lng]);
            window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'locationSelected',
                latitude: e.latlng.lat,
                longitude: e.latlng.lng
            }));
        });
        ` : ''}

        window.addEventListener('message', function(event) {
            try {
                var data = JSON.parse(event.data);
                
                if (data.type === 'setLocation') {
                    marker.setLatLng([data.latitude, data.longitude]);
                    map.setView([data.latitude, data.longitude], currentZoom, { animate: true });
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                        type: 'locationUpdated',
                        latitude: data.latitude,
                        longitude: data.longitude
                    }));
                } else if (data.type === 'updateMarker') {
                    var newMarkerHTML = data.profileImage 
                      ? \`<div style="width: 43px; height: 55px; position: relative; display: flex;">
          <div style="position: absolute; bottom: -4px; left: 50%; transform: translateX(-50%); width: 26; height: 20; z-index: -1;">
          <svg xmlns="http://www.w3.org/2000/svg" width="26" height="20" viewBox="0 0 26 20" fill="none">
<path d="M15.1142 15.9617C13.8166 17.5833 11.35 17.5833 10.0524 15.9617L2.01319 5.91492C0.314932 3.7926 1.82596 0.648315 4.54411 0.648315H20.6225C23.3407 0.648315 24.8517 3.7926 23.1534 5.91492L15.1142 15.9617Z" fill="\${data.color}"/>
</svg>
          </div>
          <div style="width: 43px; height: 43px; border-radius: 50%; background: \${data.color}; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(0,0,0,0.3);">
            <img src="${base64Image}" style="width: 37px; height: 37px; border-radius: 50%; object-fit: cover; border: 1px solid white;" onerror="this.style.display='none'" />
          </div>
        </div>\`
                      : \`<svg width="50" height="75" viewBox="0 0 50 75" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M25 75C25 75 50 43.75 25 12.5C25 12.5 0 43.75 25 75Z" fill="\${data.color}"/>
                          <circle cx="25" cy="25" r="12.5" fill="white"/>
                        </svg>\`;
                    
                    var newIcon = L.divIcon({
                        className: 'custom-marker',
                        html: newMarkerHTML,
                        iconSize: [70, 85],
                        iconAnchor: [21.5, 55],
                        popupAnchor: [0, -85]
                    });
                    marker.setIcon(newIcon);
                }
            } catch (e) { console.error('Error:', e); }
        });

        setTimeout(function() {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'mapReady' }));
        }, 500);
    </script>
</body>
</html>`;
  };

  const handleWebViewMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      
      if (data.type === 'locationSelected') {
        if (!isLocationSelectable) return;
        
        const newLocation = {
          latitude: data.latitude,
          longitude: data.longitude,
        };
        setLocation(newLocation);
      } else if (data.type === 'locationUpdated') {
        const newLocation = {
          latitude: data.latitude,
          longitude: data.longitude,
        };
        setLocation(newLocation);
      } else if (data.type === 'mapReady') {
        setIsMapReady(true);
      }
    } catch (error) {
      console.log('Error handling WebView message:', error);
    }
  };

  const getCurrentLocation = async () => {
    setIsLoadingLocation(true);

    try {
      Geolocation.getCurrentPosition(
        position => {
          const newLocation = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };

          setLocation(newLocation);

          webViewRef.current?.postMessage(
            JSON.stringify({
              type: 'setLocation',
              latitude: newLocation.latitude,
              longitude: newLocation.longitude,
            }),
          );

          setIsLoadingLocation(false);
        },
        error => {
          console.log('Location error:', error);
          setIsLoadingLocation(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 10000,
        },
      );
    } catch (err) {
      console.log('getCurrentLocation exception:', err);
      setIsLoadingLocation(false);
    }
  };

  const handleGoBack = () => {
    navigation.goBack();
  };

  const handleConfirm = () => {
    if (onConfirm && location) {
      onConfirm(location);
    }
  };

  const renderHeaderLeft = () => (
    <TouchableOpacity
      hitSlop={10}
      onPress={handleGoBack}
      style={{ padding: 5 }}
    >
      <Image source={ImagePath.headerBackArrowIcon} />
    </TouchableOpacity>
  );

  const renderHeaderTitle = () => (
    <GlobalTextComponent style={styles.headerTitle}>
      {isLocationSelectable ? t('map.selectLocation') : t('map.viewLocation')}
    </GlobalTextComponent>
  );

  const renderHeaderRight = () => (
    isLocationSelectable ? (
      <TouchableOpacity
        onPress={handleConfirm}
        style={{ padding: 5 }}
      >
        <GlobalTextComponent style={styles.confirmText}>
          {t('map.confirm')}
        </GlobalTextComponent>
      </TouchableOpacity>
    ) : null
  );

  useEffect(() => {
    navigation.setOptions({
      headerTitle: renderHeaderTitle,
      headerLeft: renderHeaderLeft,
      headerRight: renderHeaderRight,
      headerStyle: {
        backgroundColor: Colors.white,
      },
      headerShadowVisible: false,
    });
  }, [navigation, location, onConfirm, t, isLocationSelectable]);

  useEffect(() => {
    const convertImageToBase64 = async () => {
      if (profileImage) {
        try {
          setIsImageReady(false);

          if (
            profileImage.startsWith('data:') ||
            profileImage.startsWith('http')
          ) {
            setBase64Image(profileImage);
            setIsImageReady(true);
            return;
          }

          const filePath = profileImage.replace('file://', '');
          const base64 = await RNFS.readFile(filePath, 'base64');
          const extension = filePath.split('.').pop()?.toLowerCase() || 'jpg';
          const mimeType = extension === 'png' ? 'image/png' : 'image/jpeg';

          setBase64Image(`data:${mimeType};base64,${base64}`);
          setIsImageReady(true);
        } catch (error) {
          console.log('Error converting image to base64:', error);
          await convertPlaceholderToBase64();
        }
      } else {
        await convertPlaceholderToBase64();
      }
    };

    const convertPlaceholderToBase64 = async () => {
      try {
        const resolvedSource = Image.resolveAssetSource(placeholderImage);

        if (resolvedSource && resolvedSource.uri) {
          if (resolvedSource.uri.startsWith('file://')) {
            const filePath = resolvedSource.uri.replace('file://', '');
            const base64 = await RNFS.readFile(filePath, 'base64');
            setBase64Image(`data:image/png;base64,${base64}`);
            setIsImageReady(true);
          } else {
            setBase64Image(resolvedSource.uri);
            setIsImageReady(true);
          }
        }
      } catch (error) {
        console.log('Error converting placeholder to base64:', error);
        const defaultSvg = `data:image/svg+xml;base64,${btoa(`
          <svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 44 44" fill="none">
            <circle cx="22" cy="22" r="22" fill="#E5E5E5"/>
            <path d="M22 22C25.3137 22 28 19.3137 28 16C28 12.6863 25.3137 10 22 10C18.6863 10 16 12.6863 16 16C16 19.3137 18.6863 22 22 22Z" fill="#999999"/>
            <path d="M22 24C14.268 24 8 28.477 8 34H36C36 28.477 29.732 24 22 24Z" fill="#999999"/>
          </svg>
        `)}`;
        setBase64Image(defaultSvg);
        setIsImageReady(true);
      }
    };

    convertImageToBase64();
  }, [profileImage, placeholderImage]);

  // Initialize location: prefer route param if valid, otherwise fetch device location.
    useEffect(() => {
    setLocation(initialLocation);
    setIsMapReady(false);
  }, [initialLocation.latitude, initialLocation.longitude]);

  useEffect(() => {
    if (isImageReady && base64Image) {
      const html = getMapHTML();
      setHtmlContent(html);
    }
  }, [isImageReady, base64Image, membershipId, mapServerUrl, isLocationSelectable]);

  useEffect(() => {
    if (
      webViewRef.current &&
      isMapReady &&
      isImageReady &&
      base64Image
    ) {
      setTimeout(() => {
        webViewRef.current?.postMessage(
          JSON.stringify({
            type: 'updateMarker',
            profileImage: base64Image,
            color: getMembershipColor(membershipId || ''),
          }),
        );
      }, 100);
    }
  }, [base64Image, isMapReady, isImageReady, membershipId]);

  return (
    <FullScreenMapComponent
      webViewRef={webViewRef}
  location={location || { latitude: 0, longitude: 0 }}
      isLoadingLocation={isLoadingLocation}
      isMapReady={isMapReady}
      isImageReady={isImageReady}
      htmlContent={htmlContent}
      isLocationSelectable={isLocationSelectable}
      handleWebViewMessage={handleWebViewMessage}
      getCurrentLocation={getCurrentLocation}
      t={t}
    />
  );
};

export default FullScreenMapContainer;