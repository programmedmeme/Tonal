//import { updateGraph } from "./graph";

let stream, audioContext, source, analyser, timeData;
let status = document.getElementById('statusMessage');
let btn = document.getElementById('mainButton');

let graph; //thing

btn.onclick = async () => {
    try {
        btn.disabled = true;
        stream = await navigator.mediaDevices.getUserMedia({audio: true});
        audioContext = new AudioContext();
        source = audioContext.createMediaStreamSource(stream);
        // source.connect(audioContext.destination);
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 4096;
        source.connect(analyser)
        timeData = new Float32Array(analyser.fftSize)

        //graph = initGraph(document.getElementById('chart'), { width: 600, height: 200 });

        detectPitch();

    } catch (error) {
        status.textContent = error.message;
    }
}


function detectPitch() {
    analyser.getFloatTimeDomainData(timeData);
    const frequency = YIN(timeData);


    if (frequency != null) {
        status.textContent = frequency.toFixed(3);

    } else {
        status.textContent = "No frequency detected";

    }

    
    setTimeout(detectPitch, 25);
}

function YIN(buf) {

    const size = buf.length;
    // zero mean
    let sum = 0;
    for (let i = 0; i < size; i++) sum += buf[i];
    const mean = sum/size;
    for (let i = 0; i < size; i++) buf[i] -= mean;


    // RMS
    let rms = 0;
    for (let i = 0; i < size; i++) {
        rms += buf[i] ** 2;
    }
    rms = Math.sqrt(rms/size);
    if (rms < 0.01) return null;

    // YIN algorithm
    const yinF = new Float32Array(size);
    for (let tau = 0; tau < size; tau++) {
        let sum = 0;
        for (let j = 0; j + tau < size; j++) {
            const diff = buf[j] - buf[j + tau];
            sum += diff ** 2;
    }
        yinF[tau] = sum;
    }

    // normalize by mean
    let runningSum = 0;
    for (let i = 1; i < size; i++) {
        n = yinF[i];
        runningSum += n
        yinF[i] = (n * i) / runningSum;
    }


    // find first big dip in yinF
    let minI = 5;
    for (let i = 1; i < size - 1; i++) {
        if (yinF[i] < 0.1) {
            while (i + 1 < size && yinF[i] > yinF[i + 1]) i++;
            minI = i;
            break;
        } 
    }

    if (minI == 5) {
        for (let i = 0; i < size - 1; i++) {
            if (yinF[i] < yinF[minI]) {
                minI = i;
            }
        }
    }
    
    

    // parabolic interpolation
    const y0 = yinF[minI];
    const y1 = yinF[minI + 1];
    const y_1 = yinF[minI - 1];

    const a = 0.5 * (y1 + y_1 - 2 * y0);
    const b = 0.5 * (y1 - y_1);

    const shift = a !== 0 ? -b / (2 * a) : 0;
    const refinedTau = minI + shift;

    return (audioContext.sampleRate / refinedTau);
}
