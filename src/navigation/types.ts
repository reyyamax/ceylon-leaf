import { NavigatorScreenParams } from '@react-navigation/native';

export type TabParamList = {
  Home: undefined;
  Shop: undefined;
  Cart: undefined;
  Orders: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  ProductDetails: { productId: string };
  Checkout: undefined;
  Auth: undefined;
  Admin: undefined;
};

// Convenience type for tab screens which can navigate both within their tab
// navigator and to screens provided by the parent stack.
export type AppNavigationParamList = RootStackParamList & TabParamList;
