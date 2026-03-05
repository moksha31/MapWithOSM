import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  ImageSourcePropType,
  Platform,
  ViewStyle,
} from 'react-native';
import { WebView } from 'react-native-webview';
import Geolocation from '@react-native-community/geolocation';
import ImagePath from '../assets/images/ImagePath';
import Colors from '../utils/Colors';
import { getHeight, getWidth } from '../utils/GConstants';
import RNFS from 'react-native-fs';
import { getMembershipColor } from '../utils/MembershipColors';
import { AppConfig } from '../constants/config';

interface WebViewMapComponentProps {
  onLocationSelect?: (location: {
    latitude: number;
    longitude: number;
  }) => void;
  initialLocation?: {
    latitude: number;
    longitude: number;
  };
  onExpandPress?: () => void;
  profileImage?: string;
  placeholderImage?: ImageSourcePropType;
  membershipId?: string;
  locationUpdateTrigger?: number;
  showCurrentLocationButton?: boolean;
  showExpandButton?: boolean;
  isLocationSelectable?: boolean;
  containerStyle?: ViewStyle;
}

const WebViewMapComponent: React.FC<WebViewMapComponentProps> = ({
  onLocationSelect,
  initialLocation = { latitude: 25.3548, longitude: 51.1839 },
  onExpandPress,
  profileImage = '',
  placeholderImage = ImagePath.addPhotoIcon,
  membershipId,
  locationUpdateTrigger = 0,
  showCurrentLocationButton = false,
  showExpandButton = false,
  isLocationSelectable = false,
  containerStyle,
}) => {
  const webViewRef = useRef<WebView>(null);
  const mapServerUrl = AppConfig.MAP_SERVER_URL;
  const [isLoading, setIsLoading] = useState(true);
  const [location, setLocation] = useState(initialLocation);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [base64Image, setBase64Image] = useState<string>('');
  const isInitialMount = useRef(true);
  const [htmlContent, setHtmlContent] = useState('');
  const [key, setKey] = useState(0);

  const getMapHTML = () => {
    const currentLat = initialLocation.latitude;
    const currentLng = initialLocation.longitude;
    const markerColor = getMembershipColor(membershipId);

    const markerHTML = base64Image
      ? `
            <div style="
          width: 43px;
          height: 55px;
          position: relative;
          display: flex;
        ">
          <div style="
            position: absolute;
            bottom: -4px;
            left: 50%;
            transform: translateX(-50%);
            width: 26;
            height: 20;
            z-index: -1;
          ">
          <svg xmlns="http://www.w3.org/2000/svg" width="26" height="20" viewBox="0 0 26 20" fill="none">
<path d="M15.1142 15.9617C13.8166 17.5833 11.35 17.5833 10.0524 15.9617L2.01319 5.91492C0.314932 3.7926 1.82596 0.648315 4.54411 0.648315H20.6225C23.3407 0.648315 24.8517 3.7926 23.1534 5.91492L15.1142 15.9617Z" fill="${markerColor}"/><g filter="url(#filter0_d_4049_7784)">

</g>
<defs>
<filter id="filter0_d_4049_7784" x="-6.91414e-06" y="2.70605e-05" width="25.1666" height="19.1227" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
<feFlood flood-opacity="0" result="BackgroundImageFix"/>
<feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha"/>
<feOffset dy="0.648288"/>
<feGaussianBlur stdDeviation="0.648288"/>
<feComposite in2="hardAlpha" operator="out"/>
<feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.160784 0"/>
<feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_4049_7784"/>
<feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_4049_7784" result="shape"/>
</filter>
</defs>
</svg>
          </div>
          <div style="
            width: 43px;
            height: 43px;
            border-radius: 50%;
            background: ${markerColor};
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          ">
            <img src="${base64Image}" style="
              width: 37px;
              height: 37px;
              border-radius: 50%;
              object-fit: cover;
              border: 1px solid white;
            " onerror="this.style.display='none'" />
          </div>
        </div>
      `
      : `
        <svg width="40" height="60" viewBox="0 0 40 60" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M20 60C20 60 40 35 20 10C20 10 0 35 20 60Z" fill="${markerColor}"/>
          <circle cx="20" cy="20" r="10" fill="white"/>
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
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        html, body {
            height: 100%;
            width: 100%;
            overflow: hidden;
        }
        #map {
            height: 100%;
            width: 100%;
            ${!isLocationSelectable ? 'cursor: default !important;' : ''}
        }
        .leaflet-container {
            background: #f0f0f0;
        }
    </style>
</head>
<body>
    <div id="map"></div>
    <script>
        var map = L.map('map', {
            zoomControl: false,
            attributionControl: false
        }).setView([${currentLat}, ${currentLng}], 8);

        L.tileLayer('${mapServerUrl}/styles/basic-preview/{z}/{x}/{y}.png', {
            maxZoom: 19,
            minZoom: 1,
        }).addTo(map);

        var markerIcon = L.divIcon({
            className: 'custom-marker',
            html: \`${markerHTML}\`,
            iconSize: [60, 70],
            iconAnchor: [21.5, 55],
            popupAnchor: [0, -70]
        });

        var marker = L.marker([${currentLat}, ${currentLng}], {
            icon: markerIcon,
            draggable: false
        }).addTo(map);

        ${
          isLocationSelectable
            ? `
        map.on('click', function(e) {
            var lat = e.latlng.lat;
            var lng = e.latlng.lng;
            
            marker.setLatLng([lat, lng]);
            
            window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'locationSelected',
                latitude: lat,
                longitude: lng
            }));
        });
        `
            : ''
        }

        window.addEventListener('message', function(event) {
            try {
                var data = JSON.parse(event.data);
                
                if (data.type === 'setLocation') {
                    var lat = data.latitude;
                    var lng = data.longitude;
                    marker.setLatLng([lat, lng]);
                    map.setView([lat, lng], map.getZoom());
                    
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                        type: 'locationUpdated',
                        latitude: lat,
                        longitude: lng
                    }));
                } else if (data.type === 'updateMarker') {
                    var newMarkerHTML = data.profileImage 
                      ? \`       <div style="
          width: 43px;
          height: 55px;
          position: relative;
          display: flex;
        ">
          <div style="
            position: absolute;
            bottom: -4px;
            left: 50%;
            transform: translateX(-50%);
            width: 26;
            height: 20;
            z-index: -1;
          ">
          <svg xmlns="http://www.w3.org/2000/svg" width="26" height="20" viewBox="0 0 26 20" fill="none">
<path d="M15.1142 15.9617C13.8166 17.5833 11.35 17.5833 10.0524 15.9617L2.01319 5.91492C0.314932 3.7926 1.82596 0.648315 4.54411 0.648315H20.6225C23.3407 0.648315 24.8517 3.7926 23.1534 5.91492L15.1142 15.9617Z" fill="\${data.color}"/><g filter="url(#filter0_d_4049_7784)">

</g>
<defs>
<filter id="filter0_d_4049_7784" x="-6.91414e-06" y="2.70605e-05" width="25.1666" height="19.1227" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
<feFlood flood-opacity="0" result="BackgroundImageFix"/>
<feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha"/>
<feOffset dy="0.648288"/>
<feGaussianBlur stdDeviation="0.648288"/>
<feComposite in2="hardAlpha" operator="out"/>
<feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.160784 0"/>
<feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_4049_7784"/>
<feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_4049_7784" result="shape"/>
</filter>
</defs>
</svg>
          </div>
          <div style="
            width: 43px;
            height: 43px;
            border-radius: 50%;
             background: \${data.color};
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          ">
            <img src="${base64Image}" style="
              width: 37px;
              height: 37px;
              border-radius: 50%;
              object-fit: cover;
              border: 1px solid white;
            " onerror="this.style.display='none'" />
          </div>
        </div>\`
                      : \`<svg width="40" height="60" viewBox="0 0 40 60" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M20 60C20 60 40 35 20 10C20 10 0 35 20 60Z" fill="\${data.color}"/>
                          <circle cx="20" cy="20" r="10" fill="white"/>
                        </svg>\`;
                    
                    var newIcon = L.divIcon({
                        className: 'custom-marker',
                        html: newMarkerHTML,
                        iconSize: [60, 70],
                        iconAnchor: [21.5, 55],
                        popupAnchor: [0, -70]
                    });
                    marker.setIcon(newIcon);
                }
            } catch (e) {
                console.error('Error parsing message:', e);
            }
        });

        setTimeout(function() {
            window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'mapReady'
            }));
        }, 500);
    </script>
</body>
</html>
    `;
  };

  const handleWebViewMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);

      if (data.type === 'locationSelected') {
        // Only process if location is selectable
        if (!isLocationSelectable) return;

        const newLocation = {
          latitude: data.latitude,
          longitude: data.longitude,
        };
        setLocation(newLocation);

        if (onLocationSelect) {
          onLocationSelect(newLocation);
        }
      } else if (data.type === 'locationUpdated') {
        const newLocation = {
          latitude: data.latitude,
          longitude: data.longitude,
        };
        setLocation(newLocation);
      } else if (data.type === 'mapReady') {
        setIsLoading(false);
      }
    } catch (error) {
      console.log('Error handling WebView message:', error);
    }
  };

  const getCurrentLocation = () => {
    setIsLoadingLocation(true);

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

        if (onLocationSelect) {
          onLocationSelect(newLocation);
        }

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
  };

  useEffect(() => {
    if (locationUpdateTrigger > 0 && Platform.OS === 'android') {
      console.log('Forcing reload due to confirmed location');
      setLocation(initialLocation);

      if (base64Image) {
        const html = getMapHTML();
        setHtmlContent(html);
        setKey(prev => prev + 1);
      }
    }
  }, [locationUpdateTrigger]);

  useEffect(() => {
    const convertImageToBase64 = async () => {
      if (profileImage) {
        try {
          if (
            profileImage.startsWith('data:') ||
            profileImage.startsWith('http')
          ) {
            setBase64Image(profileImage);
            return;
          }

          const filePath = profileImage.replace('file://', '');
          const base64 = await RNFS.readFile(filePath, 'base64');
          const extension = filePath.split('.').pop()?.toLowerCase() || 'jpg';
          const mimeType = extension === 'png' ? 'image/png' : 'image/jpeg';

          setBase64Image(`data:${mimeType};base64,${base64}`);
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
          } else {
            setBase64Image(resolvedSource.uri);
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
      }
    };

    convertImageToBase64();
  }, [profileImage]);

  useEffect(() => {
    if (base64Image) {
      const html = getMapHTML();
      setHtmlContent(html);
    }
  }, [base64Image, membershipId, mapServerUrl, isLocationSelectable]);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    const locationChanged =
      initialLocation.latitude !== location.latitude ||
      initialLocation.longitude !== location.longitude;

    if (locationChanged) {
      setLocation(initialLocation);

      if (Platform.OS === 'android') {
        setIsLoading(true);
        const html = getMapHTML();
        setHtmlContent(html);
        setKey(prev => prev + 1);

        setTimeout(() => {
          setIsLoading(false);
        }, 500);
      } else {
        if (webViewRef.current && !isLoading) {
          webViewRef.current.postMessage(
            JSON.stringify({
              type: 'setLocation',
              latitude: initialLocation.latitude,
              longitude: initialLocation.longitude,
            }),
          );
        }
      }
    }
  }, [initialLocation.latitude, initialLocation.longitude]);

  useEffect(() => {
    if (webViewRef.current && !isLoading && base64Image) {
      webViewRef.current.postMessage(
        JSON.stringify({
          type: 'updateMarker',
          profileImage: base64Image,
          color: getMembershipColor(membershipId),
        }),
      );
    }
  }, [base64Image, isLoading, membershipId]);

  // Check if any buttons should be shown
  const shouldShowControls =
    (showCurrentLocationButton && onLocationSelect) ||
    (showExpandButton && onExpandPress);

  return (
    <View style={[styles.container, containerStyle]}>
      {htmlContent ? (
        <WebView
          key={key}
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
          scalesPageToFit={true}
          setBuiltInZoomControls={false}
          setDisplayZoomControls={false}
        />
      ) : null}
      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.redRibbon} />
        </View>
      )}

      {shouldShowControls && (
        <View style={styles.controlsContainer}>
          {showCurrentLocationButton && (
            <TouchableOpacity
              onPress={getCurrentLocation}
              disabled={isLoadingLocation}
              style={[
                styles.controlButton,
                styles.currentLocationButton,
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
          )}

          {showExpandButton && onExpandPress && (
            <TouchableOpacity
              onPress={onExpandPress}
              style={[styles.controlButton, styles.expandButton, showExpandButton && !showCurrentLocationButton && styles.expandButtonShow]}
            >
              <Image
                source={ImagePath.expandMapIcon}
                style={styles.controlIcon}
                resizeMode="contain"
              />
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: getHeight(200),
    borderRadius: getWidth(5),
    overflow: 'hidden',
    marginBottom: getHeight(16),
    backgroundColor: Colors.alabaster,
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.alabaster,
  },
  controlsContainer: {
    position: 'absolute',
    top: getHeight(14),
    bottom: getHeight(14),
    right: getWidth(14),
    flexDirection: 'column',
    gap: getHeight(10),
    justifyContent: 'space-between',
  },
  controlButton: {},
  controlButtonDisabled: {
    opacity: 0.5,
  },
  currentLocationButton: {},
  expandButton: {},
  controlIcon: {
    width: 24,
    height: 24,
  },
  expandButtonShow: {
    position: 'absolute',
    right: 0,
    bottom: 0,
  }
});

export default WebViewMapComponent;