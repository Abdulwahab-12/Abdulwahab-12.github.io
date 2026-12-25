// From the paper, doi.org/10.3390/informatics13120217, and results/tables in github.com/Abdulwahab-12/retro-quantbench.
// cards: seconds per molecule in the default setting. null = does not fit, true = fits, speed not reported.
// diff: [k, difference from the 16-bit model in percentage points, 95% low, 95% high], augmented setting, top-k accuracy.
window.QUANT = {
cards:{
"2070":{gb:8,sec:{bf16:null,int8_ao:null,nf4:true,nf4dq:true,fp4:true}},
"2080ti":{gb:11,sec:{bf16:null,int8_ao:40.7,nf4:18.0,nf4dq:18.4,fp4:18.3}},
"5090":{gb:32,sec:{bf16:4.5,int8_ao:9.6,nf4:5.1,nf4dq:5.3,fp4:5.2}}
},
diff:{"int8_ao": [[1, -0.34, -0.71, 0.03], [3, 0.28, -0.16, 0.72], [5, 0.04, -0.37, 0.45], [10, -0.04, -0.45, 0.37]], "nf4": [[1, -1.84, -2.56, -1.11], [3, -0.08, -0.75, 0.59], [5, 0.04, -0.56, 0.64], [10, 0.84, 0.31, 1.37]], "nf4dq": [[1, -1.64, -2.36, -0.92], [3, -0.26, -0.9, 0.38], [5, 0.06, -0.51, 0.63], [10, 0.66, 0.15, 1.17]], "fp4": [[1, -2.96, -3.85, -2.07], [3, -1.2, -1.93, -0.47], [5, -0.42, -1.05, 0.22], [10, 0.24, -0.35, 0.83]]}
};
