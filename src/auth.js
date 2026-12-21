import { initializeApp } from "@firebase/app";
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  FacebookAuthProvider,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile
} from "@firebase/auth";

const authForm = document.getElementById("auth-form");
const authTabs = document.querySelectorAll("[data-auth-mode]");
const authTitle = document.getElementById("auth-title");
const authDescription = document.getElementById("auth-description");
const authSubmit = document.getElementById("auth-submit");
const authStatus = document.getElementById("auth-status");
const nameField = document.getElementById("name-field");
const confirmField = document.getElementById("confirm-field");
const stayField = document.getElementById("stay-field");
const authProviders = document.getElementById("auth-providers");
const authDivider = document.getElementById("auth-divider");
const authSwitchText = document.getElementById("auth-switch-text");
const authSwitchButton = document.getElementById("auth-switch-button");
const nameInput = authForm.elements.namedItem("name");
const emailInput = authForm.elements.namedItem("email");
const passwordInput = authForm.elements.namedItem("password");
const confirmPasswordInput = authForm.elements.namedItem("confirmPassword");
const stayLoggedInInput = authForm.elements.namedItem("stayLoggedIn");

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};
const missingConfig = Object.entries(firebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => `VITE_FIREBASE_${key.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase()}`);

let auth = null;
let authMode = "login";
let initializationError = "";

if (missingConfig.length === 0) {
  try {
    auth = getAuth(initializeApp(firebaseConfig));
  } catch (error) {
    initializationError = error.message;
    authStatus.textContent = `Firebase could not be initialized: ${initializationError}`;
  }
} else {
  authStatus.textContent = `Authentication is not configured. Add ${missingConfig.join(", ")} to .env.local.`;
}

const setAuthMode = (mode, statusMessage) => {
  authMode = mode;
  const isRegister = authMode === "register";
  authTabs.forEach((item) => {
    item.setAttribute("aria-selected", String(item.dataset.authMode === mode));
  });
  nameField.hidden = !isRegister;
  confirmField.hidden = !isRegister;
  stayField.hidden = isRegister;
  authProviders.hidden = isRegister;
  authDivider.hidden = isRegister;
  nameInput.required = isRegister;
  confirmPasswordInput.required = isRegister;
  passwordInput.autocomplete = isRegister ? "new-password" : "current-password";
  authTitle.textContent = isRegister ? "Create your account" : "Welcome back";
  authDescription.textContent = isRegister
    ? "Join the table and start building your empire."
    : "Log in with Google, Facebook, or your email.";
  authSubmit.textContent = isRegister ? "Create account" : "Log in";
  authSwitchText.textContent = isRegister ? "Already have an account?" : "Don’t have an account?";
  authSwitchButton.textContent = isRegister ? "Log in" : "Create account";
  authStatus.textContent = statusMessage || (missingConfig.length
    ? `Authentication is not configured. Add ${missingConfig.join(", ")} to .env.local.`
    : initializationError
      ? `Firebase could not be initialized: ${initializationError}`
      : "Use your Google, Facebook, or email account to log in.");
};

const setBusy = (busy) => {
  authSubmit.disabled = busy;
  document.querySelectorAll("[data-auth-provider]").forEach((button) => {
    button.disabled = busy;
  });
};

const getPersistence = () => (
  stayLoggedInInput.checked ? browserLocalPersistence : browserSessionPersistence
);

const showAuthError = (error) => {
  const messages = {
    "auth/account-exists-with-different-credential": "An account already exists with this email. Log in using its existing sign-in method.",
    "auth/email-already-in-use": "An account already exists for this email. Please log in.",
    "auth/invalid-credential": "The email or password is incorrect.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/operation-not-allowed": "This sign-in provider is not enabled in Firebase Authentication.",
    "auth/popup-blocked": "Your browser blocked the sign-in popup. Allow popups and try again.",
    "auth/popup-closed-by-user": "Sign-in was cancelled.",
    "auth/unauthorized-domain": "This website domain is not authorized in Firebase Authentication.",
    "auth/weak-password": "Choose a stronger password with at least 6 characters."
  };
  authStatus.textContent = messages[error.code] || `Authentication failed: ${error.message}`;
};

const openGame = (user) => {
  try {
    const savedProfile = JSON.parse(localStorage.getItem("bb:profile") || "{}");
    if (savedProfile === null || typeof savedProfile !== "object" || Array.isArray(savedProfile)) {
      throw new Error("Saved player profile has an invalid format.");
    }
    const emailName = user.email ? user.email.split("@")[0] : "";
    localStorage.setItem("bb:profile", JSON.stringify({
      ...savedProfile,
      name: user.displayName || emailName || savedProfile.name || "",
      photo: user.photoURL || savedProfile.photo || null
    }));
  } catch (error) {
    authStatus.textContent = `You are signed in, but your player profile could not be saved: ${error.message}`;
    return;
  }

  window.location.assign("/play.html");
};

authTabs.forEach((tab) => {
  tab.addEventListener("click", () => setAuthMode(tab.dataset.authMode));
});

authSwitchButton.addEventListener("click", () => {
  setAuthMode(authMode === "login" ? "register" : "login");
});

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!auth) {
    authStatus.textContent = "Configure Firebase Authentication before creating an account or logging in.";
    return;
  }

  setBusy(true);
  try {
    if (authMode === "register" && passwordInput.value !== confirmPasswordInput.value) {
      authStatus.textContent = "Your passwords do not match.";
      confirmPasswordInput.focus();
      return;
    }

    await setPersistence(
      auth,
      authMode === "register" ? browserSessionPersistence : getPersistence()
    );

    if (authMode === "register") {
      const credential = await createUserWithEmailAndPassword(
        auth,
        emailInput.value.trim(),
        passwordInput.value
      );
      try {
        await updateProfile(credential.user, { displayName: nameInput.value.trim() });
      } catch (error) {
        await signOut(auth);
        throw error;
      }
      await signOut(auth);
      passwordInput.value = "";
      confirmPasswordInput.value = "";
      setAuthMode("login", "Account created. Please log in to continue.");
      passwordInput.focus();
      return;
    }

    const credential = await signInWithEmailAndPassword(
      auth,
      emailInput.value.trim(),
      passwordInput.value
    );
    openGame(credential.user);
  } catch (error) {
    showAuthError(error);
  } finally {
    setBusy(false);
  }
});

document.querySelectorAll("[data-auth-provider]").forEach((button) => {
  button.addEventListener("click", async () => {
    if (!auth) {
      authStatus.textContent = "Configure Firebase Authentication and enable this provider to continue.";
      return;
    }

    const provider = button.dataset.authProvider === "facebook"
      ? new FacebookAuthProvider()
      : new GoogleAuthProvider();
    if (button.dataset.authProvider === "facebook") {
      provider.addScope("email");
    }

    setBusy(true);
    try {
      await setPersistence(auth, getPersistence());
      const credential = await signInWithPopup(auth, provider);
      openGame(credential.user);
    } catch (error) {
      showAuthError(error);
    } finally {
      setBusy(false);
    }
  });
});
