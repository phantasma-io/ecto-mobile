import { useGlobalStore } from '@/composables/GlobalStore';
import { toastController, alertController } from '@ionic/vue';

export async function getWif() {
    const state = useGlobalStore();

    console.log('Getting WIF for current account');
    let wif = state.getCurAccountWif();
    if (!wif) {
        console.log('No WIF found for current account');
        wif = await askPassToGetWif();
        if (!wif) {
            await showToastError('Password does not match for this account');
        }
    }
    return wif;
}

export const askPassToGetWif = async (): Promise<string | null> => {
    console.log('Asking for WIF...');
    return new Promise((resolve, reject) => {
        const state = useGlobalStore();
        askForPassword(pass => {
            console.log('Password entered, resolving with WIF');
            const wif = state.getCurAccountWifFromPass(pass);
            if (wif) {
                resolve(wif);
            } else {
                resolve(null); // Return null if WIF is not found
            }
        }).catch(err => {
            console.error('Error in askForPassword:', err);
            reject(err);
        });
    });
};

export const showToastError = async (message: string) => {
    const toastError = await toastController.create({
        message,
        duration: 3000,
        position: 'bottom',
        positionAnchor: 'bottom-tab-bar',
        cssClass: 'toast',
    });
    await toastError.present();
};

export const askForPassword = async (action: (password) => void, message?: string) => {
    console.log('Asking for password...');
    const alert = await alertController.create({
        header: 'Password required',
        message: message ?? 'Please enter your password to continue.',
        inputs: [
            {
                name: 'password',
                type: 'password',
                placeholder: 'Enter your password',
                attributes: {
                    autocomplete: 'current-password',
                    autocorrect: 'off',
                },
            },
        ],
        cssClass: 'my-custom-class',
        backdropDismiss: false,
        buttons: [
            {
                text: 'Cancel',
                role: 'cancel',
                cssClass: 'secondary',
                handler: () => {
                    console.log('Cancel clicked');
                },
            },
            {
                text: 'OK',
                handler: async data => {
                    console.log('Password entered:', data.password);
                    action(data.password);
                },
            },
        ],
    });
    await alert.present();
};

function shadeColor(color: string, percent: number) {
    const f = parseInt(color.slice(1), 16);
    const t = percent < 0 ? 0 : 255;
    const p = Math.abs(percent) / 100;
    const R = f >> 16;
    const G = (f >> 8) & 0x00ff;
    const B = f & 0x0000ff;
    return (
        '#' +
        (0x1000000 + (Math.round((t - R) * p) + R) * 0x10000 + (Math.round((t - G) * p) + G) * 0x100 + (Math.round((t - B) * p) + B))
            .toString(16)
            .slice(1)
    );
}

function hexToHsl(hex: string) {
    // Convert hex to RGB first
    let r = 0,
        g = 0,
        b = 0;
    if (hex.length == 4) {
        r = parseInt('0x' + hex[1] + hex[1]);
        g = parseInt('0x' + hex[2] + hex[2]);
        b = parseInt('0x' + hex[3] + hex[3]);
    } else if (hex.length == 7) {
        r = parseInt('0x' + hex[1] + hex[2]);
        g = parseInt('0x' + hex[3] + hex[4]);
        b = parseInt('0x' + hex[5] + hex[6]);
    }
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b),
        min = Math.min(r, g, b);
    let h = 0,
        s = 0,
        l = (max + min) / 2;

    if (max != min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r:
                h = (g - b) / d + (g < b ? 6 : 0);
                break;
            case g:
                h = (b - r) / d + 2;
                break;
            case b:
                h = (r - g) / d + 4;
                break;
        }
        h /= 6;
    }
    return {
        h: Math.round(h * 360),
        s: Math.round(s * 100),
        l: Math.round(l * 100),
    };
}

export function setPrimaryColor(color: string) {
    const htmlEl = document.querySelector('html');
    if (htmlEl) {
        htmlEl.style.setProperty('--ion-color-primary', color);
        htmlEl.style.setProperty(
            '--ion-color-primary-rgb',
            `${parseInt(color.slice(1, 3), 16)}, ${parseInt(color.slice(3, 5), 16)}, ${parseInt(color.slice(5, 7), 16)}`
        );
        htmlEl.style.setProperty('--ion-color-primary-contrast', '#ffffff');
        htmlEl.style.setProperty('--ion-color-primary-shade', shadeColor(color, -10));
        htmlEl.style.setProperty('--ion-color-primary-tint', shadeColor(color, 10));
        htmlEl.style.setProperty('--ion-color-primary-h', `${hexToHsl(color).h}`);
        htmlEl.style.setProperty('--ion-color-primary-s', `${hexToHsl(color).s}%`);
        htmlEl.style.setProperty('--ion-color-primary-l', `${hexToHsl(color).l}%`);

        // Set stepped colors for Ionic theme (steps: 50 to 950)
        const steps = [50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800, 850, 900, 950];
        // For primary color, generate tints for text and shades for background
        steps.forEach(step => {
            htmlEl.style.setProperty(`--ion-color-primary-step-${step}`, shadeColor(color, -step * 0.1));
        });

        // Generate secondary color: slightly darker and shifted hue
        const hsl = hexToHsl(color);
        // Shift hue by +20 degrees, clamp to 360
        let newHue = (hsl.h - 10) % 360;
        // Darken by reducing lightness by 10%
        let newLightness = Math.max(hsl.l - 15, 10);
        // Compose new HSL color
        const secondaryHsl = `hsl(${newHue}, ${hsl.s}%, ${newLightness}%)`;
        htmlEl.style.setProperty('--ion-color-secondary', secondaryHsl);

        // Optionally set stepped secondary colors
        steps.forEach(step => {
            // Increase darkness for secondary steps
            const stepLightness = Math.max(newLightness - step * 0.1, 0);
            const stepColor = `hsl(${newHue}, ${hsl.s}%, ${stepLightness}%)`;
            htmlEl.style.setProperty(`--ion-color-secondary-step-${step}`, stepColor);
        });
    }
}
