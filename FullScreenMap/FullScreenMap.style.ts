import { StyleSheet } from 'react-native';
import Colors from '../../utils/Colors';
import { getHeight, getWidth } from '../../utils/GConstants';
import FontSize from '../../utils/FontSize';
import FontFamily from '../../assets/fonts/FontFamily';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  headerTitle: {
    fontSize: FontSize.size18,
    fontFamily: FontFamily.plusJakartaSansBold,
    color: Colors.black,
    marginLeft: getWidth(33),
    textAlign: 'left',
    flex: 1,
  },
  confirmText: {
    fontSize: FontSize.size16,
    color: Colors.deepCerulean,
    fontFamily: FontFamily.plusJakartaSansSemiBold,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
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
  rightControls: {
    position: 'absolute',
    right: getWidth(16),
    top: getHeight(20),
    gap: getHeight(12),
  },
  controlButton: {
    width: getWidth(44),
    height: getHeight(44),
    justifyContent: 'center',
    alignItems: 'center',
  },
  controlButtonDisabled: {
    opacity: 0.5,
  },
  controlIcon: {
    width: 24,
    height: 24,
  },
  locationCard: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    backgroundColor: Colors.white,
    padding: getWidth(16),
    shadowColor: Colors.black,
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationIcon: {
    width: 24,
    height: 24,
    marginRight: getWidth(12),
  },
  locationTextContainer: {
    flex: 1,
  },
  locationLabel: {
    fontSize: FontSize.size14,
    color: Colors.grey666666,
    fontFamily: FontFamily.plusJakartaSansRegular,
    marginBottom: 4,
  },
  locationCoords: {
    fontSize: FontSize.size16,
    color: Colors.black,
    fontFamily: FontFamily.plusJakartaSansSemiBold,
  },
});